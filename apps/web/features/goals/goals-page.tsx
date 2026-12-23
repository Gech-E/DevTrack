'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calendar, FolderKanban, Pencil, Plus, Search, Target, Trash2 } from 'lucide-react';
import { LearningGoalStatus, type LearningGoal, type Project } from '@devtrack/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { getErrorMessage } from '@/features/auth/auth-provider';
import { api } from '@/lib/api';
import {
  dateInputToIso,
  formatDate,
  formatGoalStatus,
  formatLabel,
  goalStatusVariant,
  isOverdue,
  toDateInputValue,
} from '@/lib/labels';

const statuses = Object.values(LearningGoalStatus);

export function GoalsPage() {
  const { toast } = useToast();
  const [goals, setGoals] = React.useState<LearningGoal[]>([]);
  const [projects, setProjects] = React.useState<Project[]>([]);
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [targetDate, setTargetDate] = React.useState('');
  const [projectId, setProjectId] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  // Filters
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');

  // Edit dialog
  const [editing, setEditing] = React.useState<LearningGoal | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');
  const [editStatus, setEditStatus] = React.useState<LearningGoalStatus>(LearningGoalStatus.ACTIVE);
  const [editTargetDate, setEditTargetDate] = React.useState('');
  const [editProjectId, setEditProjectId] = React.useState('');
  const [savingEdit, setSavingEdit] = React.useState(false);
  const [editError, setEditError] = React.useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = React.useState<LearningGoal | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [goalRows, projectRows] = await Promise.all([api.listGoals(), api.listProjects()]);
      setGoals(goalRows);
      setProjects(projectRows);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filteredGoals = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return goals.filter((goal) => {
      if (statusFilter !== 'ALL' && goal.status !== statusFilter) return false;
      if (query) {
        const matchesTitle = goal.title.toLowerCase().includes(query);
        const matchesDesc = (goal.description ?? '').toLowerCase().includes(query);
        const matchesProject = (goal.project?.name ?? '').toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc && !matchesProject) return false;
      }
      return true;
    });
  }, [goals, search, statusFilter]);

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createGoal({
        title,
        description: description.trim() || undefined,
        targetDate: dateInputToIso(targetDate),
        status: LearningGoalStatus.ACTIVE,
        projectId: projectId || null,
      });
      setGoals((current) => [created, ...current]);
      setTitle('');
      setDescription('');
      setTargetDate('');
      setProjectId('');
      toast('Learning goal added.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function onStatusChange(goal: LearningGoal, status: LearningGoalStatus) {
    setError(null);
    try {
      const updated = await api.updateGoal(goal.id, { status });
      setGoals((current) => current.map((item) => (item.id === goal.id ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function onProjectChange(goal: LearningGoal, nextProjectId: string) {
    setError(null);
    try {
      const updated = await api.updateGoal(goal.id, {
        projectId: nextProjectId || null,
      });
      setGoals((current) => current.map((item) => (item.id === goal.id ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function openEdit(goal: LearningGoal) {
    setEditing(goal);
    setEditTitle(goal.title);
    setEditDescription(goal.description ?? '');
    setEditStatus(goal.status);
    setEditTargetDate(toDateInputValue(goal.targetDate));
    setEditProjectId(goal.projectId ?? '');
    setEditError(null);
  }

  async function onSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = await api.updateGoal(editing.id, {
        title: editTitle,
        description: editDescription.trim() || null,
        status: editStatus,
        targetDate: dateInputToIso(editTargetDate) ?? null,
        projectId: editProjectId || null,
      });
      setGoals((current) => current.map((item) => (item.id === editing.id ? updated : item)));
      setEditing(null);
      toast('Learning goal updated.');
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
      await api.deleteGoal(deleteTarget.id);
      setGoals((current) => current.filter((goal) => goal.id !== deleteTarget.id));
      toast('Learning goal deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-up mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <header className="max-w-2xl">
        <p className="text-sm tracking-[0.2em] text-[var(--accent)] uppercase">Growth</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Learning goals</h1>
        <p className="mt-2 text-[var(--muted)]">
          Set clear destinations and optionally link a project so daily tasks push them forward.
        </p>
      </header>

      <section className="panel space-y-5 p-6">
        <div>
          <h2 className="text-lg font-semibold">New goal</h2>
          <p className="text-sm text-[var(--muted)]">
            One clear objective. Link a project when ready.
          </p>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onCreate}>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="goal-title">Title</Label>
            <Input
              id="goal-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Comfortable with NestJS auth"
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-description">Notes</Label>
            <Input
              id="goal-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional context"
              maxLength={2000}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="goal-target">Target date</Label>
            <Input
              id="goal-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="goal-project">Linked project</Label>
            <select
              id="goal-project"
              className="w-full"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? 'Saving…' : 'Add goal'}
            </Button>
          </div>
        </form>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <Input
            aria-label="Search goals"
            placeholder="Search goals…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter goals by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">All statuses</option>
          {statuses.map((status) => (
            <option key={status} value={status}>
              {formatLabel(status)}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="panel h-24 animate-pulse" />
          ))}
        </div>
      ) : filteredGoals.length === 0 ? (
        <div className="panel flex flex-col items-center justify-center px-6 py-12 text-center">
          <Target className="h-8 w-8 text-[var(--muted)]" />
          <p className="mt-3 font-medium">
            {goals.length === 0 ? 'No learning goals yet' : 'No matching goals'}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">
            {goals.length === 0
              ? 'Add your first learning goal above to start tracking growth.'
              : 'Try adjusting your search or status filter.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {filteredGoals.map((goal) => {
            const overdue = isOverdue(
              goal.targetDate,
              goal.status === LearningGoalStatus.COMPLETED,
            );

            return (
              <article
                key={goal.id}
                className="panel flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-semibold">{goal.title}</h3>
                    <Badge variant={goalStatusVariant(goal.status)}>
                      {formatGoalStatus(goal.status)}
                    </Badge>
                    {goal.targetDate ? (
                      <Badge variant={overdue ? 'danger' : 'default'} className="gap-1">
                        <Calendar className="h-3 w-3" />
                        {overdue ? 'Past target · ' : 'Target '}
                        {formatDate(goal.targetDate)}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm text-[var(--muted)]">{goal.description ?? 'No notes'}</p>
                  {goal.project ? (
                    <Link
                      href={`/projects/${goal.project.id}`}
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline"
                    >
                      <FolderKanban className="h-3.5 w-3.5" />
                      {goal.project.name}
                    </Link>
                  ) : null}
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <select
                    aria-label={`Project for ${goal.title}`}
                    value={goal.projectId ?? ''}
                    onChange={(e) => void onProjectChange(goal, e.target.value)}
                  >
                    <option value="">No project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={`Status for ${goal.title}`}
                    value={goal.status}
                    onChange={(e) =>
                      void onStatusChange(goal, e.target.value as LearningGoalStatus)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {formatLabel(status)}
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit ${goal.title}`}
                    onClick={() => openEdit(goal)}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-300 hover:bg-red-500/15 hover:text-red-200"
                    aria-label={`Delete ${goal.title}`}
                    onClick={() => setDeleteTarget(goal)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title="Edit learning goal"
        description="Update the goal objective, notes, status, target date, or linked project."
      >
        <form className="space-y-4" onSubmit={onSaveEdit}>
          <div className="space-y-2">
            <Label htmlFor="edit-goal-title">Title</Label>
            <Input
              id="edit-goal-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-goal-description">Notes</Label>
            <Textarea
              id="edit-goal-description"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-goal-status">Status</Label>
              <select
                id="edit-goal-status"
                className="w-full"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as LearningGoalStatus)}
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {formatLabel(status)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-goal-target">Target date</Label>
              <Input
                id="edit-goal-target"
                type="date"
                value={editTargetDate}
                onChange={(e) => setEditTargetDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-goal-project">Linked project</Label>
            <select
              id="edit-goal-project"
              className="w-full"
              value={editProjectId}
              onChange={(e) => setEditProjectId(e.target.value)}
            >
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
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
        title="Delete learning goal?"
        description={`"${deleteTarget?.title ?? ''}" will be permanently deleted.`}
        confirmLabel="Delete goal"
        busy={deleting}
        onConfirm={() => void onConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
