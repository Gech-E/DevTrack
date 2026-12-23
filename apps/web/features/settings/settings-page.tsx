'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { getErrorMessage, useAuth } from '@/features/auth/auth-provider';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/labels';

export function SettingsPage() {
  const router = useRouter();
  const { user, updateUser, logout } = useAuth();
  const { toast } = useToast();

  // Profile form
  const [name, setName] = React.useState(user?.name ?? '');
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileError, setProfileError] = React.useState<string | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = React.useState('');
  const [newPassword, setNewPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [savingPassword, setSavingPassword] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);

  // Delete account
  const [deletePassword, setDeletePassword] = React.useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (user?.name) {
      setName(user.name);
    }
  }, [user?.name]);

  async function onSaveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setSavingProfile(true);
    try {
      const updated = await api.updateProfile({ name });
      updateUser(updated);
      toast('Profile updated.');
    } catch (err) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function onChangePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError(null);

    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await api.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setPasswordError(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  }

  function onRequestDelete(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setDeleteError(null);
    if (!deletePassword) {
      setDeleteError('Please enter your password to confirm deletion.');
      return;
    }
    setConfirmDeleteOpen(true);
  }

  async function onConfirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteAccount({ password: deletePassword });
      await logout();
      toast('Account deleted.');
      router.replace('/');
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-up mx-auto w-full max-w-3xl space-y-8 px-6 py-10">
      <header>
        <p className="text-sm tracking-[0.2em] text-[var(--accent)] uppercase">Account</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-2 text-[var(--muted)]">Manage your profile, password, and account data.</p>
      </header>

      <section className="panel space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold">Profile</h2>
          <p className="text-sm text-[var(--muted)]">
            Signed in as <span className="text-[var(--foreground)]">{user?.email}</span>
            {user?.createdAt ? ` · Joined ${formatDate(user.createdAt)}` : ''}
          </p>
        </div>
        <form className="space-y-4" onSubmit={onSaveProfile}>
          <div className="space-y-2">
            <Label htmlFor="profile-name">Display name</Label>
            <Input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
          </div>
          {profileError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {profileError}
            </p>
          ) : null}
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? 'Saving…' : 'Save profile'}
          </Button>
        </form>
      </section>

      <section className="panel space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold">Change password</h2>
          <p className="text-sm text-[var(--muted)]">
            Changing your password keeps this browser signed in and revokes all other sessions.
          </p>
        </div>
        <form className="space-y-4" onSubmit={onChangePassword}>
          <div className="space-y-2">
            <Label htmlFor="current-password">Current password</Label>
            <Input
              id="current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="settings-new-password">New password</Label>
              <Input
                id="settings-new-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="settings-confirm-password">Confirm new password</Label>
              <Input
                id="settings-confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          </div>
          {passwordError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {passwordError}
            </p>
          ) : null}
          <Button type="submit" disabled={savingPassword}>
            {savingPassword ? 'Updating…' : 'Update password'}
          </Button>
        </form>
      </section>

      <section className="space-y-5 rounded-2xl border border-red-400/25 bg-red-950/20 p-6">
        <div>
          <h2 className="text-lg font-semibold text-red-200">Danger zone</h2>
          <p className="text-sm text-[var(--muted)]">
            Permanently delete your account and all projects, tasks, learning goals, and active
            sessions. This action cannot be undone.
          </p>
        </div>
        <form className="space-y-4" onSubmit={onRequestDelete}>
          <div className="space-y-2">
            <Label htmlFor="delete-password">Confirm your password</Label>
            <Input
              id="delete-password"
              type="password"
              autoComplete="current-password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              required
            />
          </div>
          {deleteError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {deleteError}
            </p>
          ) : null}
          <Button type="submit" variant="danger">
            Delete account
          </Button>
        </form>
      </section>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete account permanently?"
        description="Every project, task, and learning goal linked to your account will be erased immediately. This cannot be undone."
        confirmLabel="Yes, delete my account"
        busy={deleting}
        onConfirm={() => void onConfirmDelete()}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
}
