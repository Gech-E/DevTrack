'use client';

import * as React from 'react';
import Link from 'next/link';
import { FolderKanban, Pencil, Plus, Search, Target, Trash2 } from 'lucide-react';
import type { Project } from '@devtrack/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProgressBar } from '@/components/ui/progress';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { getErrorMessage } from '@/features/auth/auth-provider';
import { api } from '@/lib/api';

export function ProjectsPage() {
  const { toast } = useToast();
  const [projects, setProjects] = React.useState<Project[]>([]);
  const [search, setSearch] = React.useState('');
  const [name, setName] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Edit dialog
  const [editing, setEditing] = React.useState<Project | null>(null);
  const [editName, setEditName] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = React.useState<Project | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setProjects(await api.listProjects());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filteredProjects = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter(
      (project) =>
        project.name.toLowerCase().includes(query) ||
        (project.description ?? '').toLowerCase().includes(query),
    );
  }, [projects, search]);

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createProject({
        name,
        description: description.trim() || undefined,
      });
      setProjects((current) => [created, ...current]);
      setName('');
      setDescription('');
      toast('Project created.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  function openEdit(project: Project) {
    setEditing(project);
    setEditName(project.name);
    setEditDescription(project.description ?? '');
    setEditError(null);
  }

  async function onSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = await api.updateProject(editing.id, {
        name: editName,
        description: editDescription.trim() || null,
      });
      setProjects((current) => current.map((item) => (item.id === editing.id ? updated : item)));
      setEditing(null);
      toast('Project updated.');
    } catch (err) {
      setEditError(getErrorMessage(err));
    } finally {
      setSavingEdit(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await api.deleteProject(deleteTarget.id);
      setProjects((current) => current.filter((project) => project.id !== deleteTarget.id));
      toast('Project deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-up mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm tracking-[0.2em] text-[var(--accent)] uppercase">Workspace</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Projects</h1>
          <p className="mt-2 text-[var(--muted)]">
            Organize hands-on learning work into projects and track every task to done.
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            aria-label="Search projects"
            placeholder="Search projects…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      <section className="panel space-y-4 p-6">
        <div>
          <h2 className="text-lg font-semibold">New project</h2>
          <p className="text-sm text-[var(--muted)]">Create a container for related tasks.</p>
        </div>
        <form className="mt-2 grid gap-4 sm:grid-cols-[1fr_1fr_auto]" onSubmit={onCreate}>
          <div className="space-y-2">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              placeholder="e.g. Learning NestJS"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-description">Description</Label>
            <Input
              id="project-description"
              placeholder="Optional summary"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </form>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="panel h-36 animate-pulse" />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-12 text-center">
          <FolderKanban className="h-8 w-8 text-[var(--muted)]" />
          <p className="mt-3 font-medium">
            {projects.length === 0 ? 'No projects yet' : 'No matching projects'}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {projects.length === 0
              ? 'Create your first project above to start organizing tasks.'
              : 'Try clearing your search query.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filteredProjects.map((project) => {
            const total = project.taskCounts?.total ?? 0;
            const done = project.taskCounts?.done ?? 0;
            const inProgress = project.taskCounts?.inProgress ?? 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;

            return (
              <article key={project.id} className="panel flex flex-col justify-between gap-4 p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold">
                      <Link
                        className="transition-colors hover:text-[var(--accent)]"
                        href={`/projects/${project.id}`}
                      >
                        {project.name}
                      </Link>
                    </h3>
                    {project.goalCount ? (
                      <Badge variant="accent" className="shrink-0 gap-1">
                        <Target className="h-3 w-3" />
                        {project.goalCount}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-sm text-[var(--muted)]">
                    {project.description ?? 'No description'}
                  </p>
                  <div className="mt-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                      <span>
                        {done}/{total} task{total === 1 ? '' : 's'} done
                        {inProgress > 0 ? ` · ${inProgress} active` : ''}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} label={`${project.name} task completion`} />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <Button asChild variant="secondary" size="sm">
                    <Link href={`/projects/${project.id}`}>Open project</Link>
                  </Button>
                  <div className="flex gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit ${project.name}`}
                      onClick={() => openEdit(project)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-300 hover:bg-red-500/15 hover:text-red-200"
                      aria-label={`Delete ${project.name}`}
                      onClick={() => setDeleteTarget(project)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit project"
        description="Update the project name or description."
      >
        <form className="space-y-4" onSubmit={onSaveEdit}>
          <div className="space-y-2">
            <Label htmlFor="edit-project-name">Name</Label>
            <Input
              id="edit-project-name"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              maxLength={120}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-project-description">Description</Label>
            <Textarea
              id="edit-project-description"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              maxLength={2000}
            />
          </div>
          {editError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {editError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingEdit}>
              {savingEdit ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete project?"
        description={`"${deleteTarget?.name ?? ''}" and all of its tasks will be permanently deleted. Linked learning goals will remain unlinked.`}
        confirmLabel="Delete project"
        busy={deleting}
        onConfirm={() => void onConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
