'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { FolderKanban, LayoutDashboard, LogOut, Menu, Settings, Target, X } from 'lucide-react';
import { APP_NAME } from '@devtrack/shared';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/auth-provider';
import { cn } from '@/lib/utils';

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loading } = useAuth();

  React.useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[var(--muted)]">
        <div className="flex items-center gap-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-[var(--accent)]" />
          Loading…
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppHeader() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);

  React.useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function onLogout() {
    setSigningOut(true);
    try {
      await logout();
      router.replace('/login');
    } finally {
      setSigningOut(false);
    }
  }

  const initial = user?.name?.trim().charAt(0).toUpperCase() || '?';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[#07131a]/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-6 py-3.5">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="brand flex items-center gap-2 text-lg font-semibold">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
            {APP_NAME}
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                    active
                      ? 'bg-white/10 text-[var(--foreground)]'
                      : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--foreground)]',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/settings"
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pr-3 pl-1 text-sm text-[var(--foreground)] transition-colors hover:bg-white/10"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)]/20 text-xs font-semibold text-[#7fe6db]">
              {initial}
            </span>
            <span className="max-w-[140px] truncate">{user?.name}</span>
          </Link>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void onLogout()}
            disabled={signingOut}
          >
            <LogOut className="h-3.5 w-3.5" />
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </div>

        <button
          type="button"
          className="rounded-md border border-white/10 p-2 text-[var(--foreground)] md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-label="Toggle navigation menu"
        >
          {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {menuOpen ? (
        <div className="border-t border-[var(--border)] bg-[#07131a]/95 px-6 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm',
                    active
                      ? 'bg-white/10 text-[var(--foreground)]'
                      : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--foreground)]',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-4">
            <span className="truncate text-sm text-[var(--muted)]">{user?.email}</span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void onLogout()}
              disabled={signingOut}
            >
              {signingOut ? 'Signing out…' : 'Sign out'}
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
