'use client';

import * as React from 'react';
import Link from 'next/link';
import { Calendar, Columns3, List, Pencil, Plus, Search, Target, Trash2 } from 'lucide-react';
import {
  TaskPriority,
  TaskStatus,
  type LearningGoal,
  type Project,
  type Task,
} from '@devtrack/shared';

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
import {
  dateInputToIso,
  formatDate,
  formatLabel,
  goalStatusVariant,
  isOverdue,
  taskPriorityVariant,
  taskStatusVariant,
  toDateInputValue,
} from '@/lib/labels';
import { cn } from '@/lib/utils';

const statuses = Object.values(TaskStatus);
const priorities = Object.values(TaskPriority);

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const { toast } = useToast();
  const [project, setProject] = React.useState<Project | null>(null);
  const [tasks, setTasks] = React.useState<Task[]>([]);
  const [linkedGoals, setLinkedGoals] = React.useState<LearningGoal[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Create task form
  const [title, setTitle] = React.useState('');
  const [description, setDescription] = React.useState('');
  const [priority, setPriority] = React.useState<TaskPriority>(TaskPriority.MEDIUM);
  const [dueDate, setDueDate] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);

  // Filters & view mode
  const [viewMode, setViewMode] = React.useState<'list' | 'board'>('list');
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = React.useState<string>('ALL');

  // Edit project dialog
  const [editProjectOpen, setEditProjectOpen] = React.useState(false);
  const [projectName, setProjectName] = React.useState('');
  const [projectDescription, setProjectDescription] = React.useState('');
  const [savingProject, setSavingProject] = React.useState(false);

  // Edit task dialog
  const [editingTask, setEditingTask] = React.useState<Task | null>(null);
  const [editTitle, setEditTitle] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');
  const [editStatus, setEditStatus] = React.useState<TaskStatus>(TaskStatus.TODO);
  const [editPriority, setEditPriority] = React.useState<TaskPriority>(TaskPriority.MEDIUM);
  const [editDueDate, setEditDueDate] = React.useState('');
  const [savingTask, setSavingTask] = React.useState(false);
  const [editTaskError, setEditTaskError] = React.useState<string | null>(null);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = React.useState<Task | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [nextProject, nextTasks, nextGoals] = await Promise.all([
        api.getProject(projectId),
        api.listTasks(projectId),
        api.listGoals({ projectId }),
      ]);
      setProject(nextProject);
      setTasks(nextTasks);
      setLinkedGoals(nextGoals);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const filteredTasks = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (statusFilter !== 'ALL' && task.status !== statusFilter) return false;
      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) return false;
      if (query) {
        const matchesTitle = task.title.toLowerCase().includes(query);
        const matchesDesc = (task.description ?? '').toLowerCase().includes(query);
        if (!matchesTitle && !matchesDesc) return false;
      }
      return true;
    });
  }, [tasks, search, statusFilter, priorityFilter]);

  const doneCount = React.useMemo(
    () => tasks.filter((task) => task.status === TaskStatus.DONE).length,
    [tasks],
  );
  const completionPct = tasks.length > 0 ? Math.round((doneCount / tasks.length) * 100) : 0;

  async function onCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await api.createTask(projectId, {
        title,
        description: description.trim() || undefined,
        priority,
        dueDate: dateInputToIso(dueDate),
      });
      setTasks((current) => [created, ...current]);
      setTitle('');
      setDescription('');
      setDueDate('');
      setPriority(TaskPriority.MEDIUM);
      toast('Task added.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function onStatusChange(task: Task, status: TaskStatus) {
    setError(null);
    try {
      const updated = await api.updateTask(projectId, task.id, { status });
      setTasks((current) => current.map((item) => (item.id === task.id ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function openEditProject() {
    if (!project) return;
    setProjectName(project.name);
    setProjectDescription(project.description ?? '');
    setEditProjectOpen(true);
  }

  async function onSaveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) return;
    setSavingProject(true);
    setError(null);
    try {
      const updated = await api.updateProject(project.id, {
        name: projectName,
        description: projectDescription.trim() || null,
      });
      setProject(updated);
      setEditProjectOpen(false);
      toast('Project updated.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSavingProject(false);
    }
  }

  function openEditTask(task: Task) {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description ?? '');
    setEditStatus(task.status);
    setEditPriority(task.priority);
    setEditDueDate(toDateInputValue(task.dueDate));
    setEditTaskError(null);
  }

  async function onSaveTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingTask) return;
    setSavingTask(true);
    setEditTaskError(null);
    try {
      const updated = await api.updateTask(projectId, editingTask.id, {
        title: editTitle,
        description: editDescription.trim() || null,
        status: editStatus,
        priority: editPriority,
        dueDate: dateInputToIso(editDueDate) ?? null,
      });
      setTasks((current) => current.map((item) => (item.id === editingTask.id ? updated : item)));
      setEditingTask(null);
      toast('Task updated.');
    } catch (err) {
      setEditTaskError(getErrorMessage(err));
    } finally {
      setSavingTask(false);
    }
  }

  async function onConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      await api.deleteTask(projectId, deleteTarget.id);
      setTasks((current) => current.filter((task) => task.id !== deleteTarget.id));
      toast('Task deleted.');
      setDeleteTarget(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  }

  function renderTaskCard(task: Task, compact = false) {
    const overdue = isOverdue(task.dueDate, task.status === TaskStatus.DONE);

    return (
      <article
        key={task.id}
        className={cn(
          'panel flex flex-col gap-3 p-4',
          overdue && 'border-red-400/30 bg-red-950/15',
          !compact && 'sm:flex-row sm:items-start sm:justify-between',
        )}
      >
        <div className="min-w-0 space-y-1.5">
          <h3 className="text-base font-semibold break-words">{task.title}</h3>
          {task.description ? (
            <p className="line-clamp-2 text-sm text-[var(--muted)]">{task.description}</p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {compact ? null : (
              <Badge variant={taskStatusVariant(task.status)}>{formatLabel(task.status)}</Badge>
            )}
            <Badge variant={taskPriorityVariant(task.priority)}>{formatLabel(task.priority)}</Badge>
            {task.dueDate ? (
              <Badge variant={overdue ? 'danger' : 'default'} className="gap-1">
                <Calendar className="h-3 w-3" />
                {overdue ? 'Overdue · ' : ''}
                {formatDate(task.dueDate)}
              </Badge>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <select
            aria-label={`Status for ${task.title}`}
            value={task.status}
            onChange={(e) => void onStatusChange(task, e.target.value as TaskStatus)}
          >
            {statuses.map((value) => (
              <option key={value} value={value}>
                {formatLabel(value)}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Edit ${task.title}`}
            onClick={() => openEditTask(task)}
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-red-300 hover:bg-red-500/15 hover:text-red-200"
            aria-label={`Delete ${task.title}`}
            onClick={() => setDeleteTarget(task)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </article>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-white/10" />
        <div className="panel h-40 animate-pulse" />
        <div className="panel h-24 animate-pulse" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="panel space-y-4 p-6">
          <p className="text-[var(--danger)]">{error ?? 'Project not found'}</p>
          <Button asChild variant="secondary">
            <Link href="/projects">Back to projects</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-up mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <div className="space-y-4">
        <Link className="text-sm text-[var(--accent)] hover:underline" href="/projects">
          ← Projects
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{project.name}</h1>
            <p className="mt-2 text-[var(--muted)]">{project.description ?? 'No description'}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={openEditProject}>
            <Pencil className="h-3.5 w-3.5" />
            Edit project
          </Button>
        </div>

        <div className="panel p-4">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>
              {doneCount} of {tasks.length} task{tasks.length === 1 ? '' : 's'} completed
            </span>
            <span className="font-medium text-[var(--foreground)]">{completionPct}%</span>
          </div>
          <ProgressBar value={completionPct} label="Project progress" className="mt-2" />
        </div>
      </div>

      {linkedGoals.length > 0 ? (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)] uppercase">
              <Target className="h-4 w-4 text-[var(--accent)]" />
              Linked learning goals
            </h2>
            <Link href="/goals" className="text-xs text-[var(--accent)] hover:underline">
              Manage goals
            </Link>
          </div>
          <div className="flex flex-wrap gap-2">
            {linkedGoals.map((goal) => (
              <Link
                key={goal.id}
                href="/goals"
                className="panel flex items-center gap-2 px-3 py-2 text-sm transition-colors hover:bg-white/10"
              >
                <span>{goal.title}</span>
                <Badge variant={goalStatusVariant(goal.status)}>{formatLabel(goal.status)}</Badge>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="panel space-y-4 p-6">
        <div>
          <h2 className="text-lg font-semibold">New task</h2>
          <p className="text-sm text-[var(--muted)]">
            Break this project down into actionable tasks with optional notes and due dates.
          </p>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={onCreate}>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="task-title">Title</Label>
            <Input
              id="task-title"
              placeholder="e.g. Add cookie-based auth e2e tests"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="task-description">Description</Label>
            <Input
              id="task-description"
              placeholder="Optional details or acceptance criteria"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={5000}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-priority">Priority</Label>
            <select
              id="task-priority"
              className="w-full"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              {priorities.map((value) => (
                <option key={value} value={value}>
                  {formatLabel(value)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="task-due">Due date</Label>
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={submitting}>
              <Plus className="h-4 w-4" />
              {submitting ? 'Adding…' : 'Add task'}
            </Button>
          </div>
        </form>
      </section>

      {error ? (
        <p role="alert" className="text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
              <Input
                aria-label="Search tasks"
                placeholder="Search tasks…"
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              aria-label="Filter tasks by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">All statuses</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {formatLabel(value)}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter tasks by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="ALL">All priorities</option>
              {priorities.map((value) => (
                <option key={value} value={value}>
                  {formatLabel(value)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex rounded-lg border border-[var(--border)] bg-black/25 p-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'list'
                  ? 'bg-white/15 text-[var(--foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]',
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                viewMode === 'board'
                  ? 'bg-white/15 text-[var(--foreground)]'
                  : 'text-[var(--muted)] hover:text-[var(--foreground)]',
              )}
            >
              <Columns3 className="h-3.5 w-3.5" />
              Board
            </button>
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="panel px-6 py-10 text-center text-sm text-[var(--muted)]">
            {tasks.length === 0
              ? 'No tasks yet. Add your first task above.'
              : 'No tasks match your current filters.'}
          </div>
        ) : viewMode === 'list' ? (
          <div className="grid gap-3">{filteredTasks.map((task) => renderTaskCard(task))}</div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {statuses.map((status) => {
              const columnTasks = filteredTasks.filter((task) => task.status === status);
              return (
                <div
                  key={status}
                  className="space-y-3 rounded-2xl border border-[var(--border)] bg-black/15 p-3"
                >
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-sm font-semibold">{formatLabel(status)}</h3>
                    <Badge variant={taskStatusVariant(status)}>{columnTasks.length}</Badge>
                  </div>
                  <div className="space-y-3">
                    {columnTasks.length === 0 ? (
                      <p className="px-1 py-4 text-center text-xs text-[var(--muted)]">No tasks</p>
                    ) : (
                      columnTasks.map((task) => renderTaskCard(task, true))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        title="Edit project"
        description="Update this project's name or description."
      >
        <form className="space-y-4" onSubmit={onSaveProject}>
          <div className="space-y-2">
            <Label htmlFor="detail-project-name">Name</Label>
            <Input
              id="detail-project-name"
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              maxLength={120}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="detail-project-description">Description</Label>
            <Textarea
              id="detail-project-description"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              maxLength={2000}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditProjectOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingProject}>
              {savingProject ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={!!editingTask}
        onClose={() => setEditingTask(null)}
        title="Edit task"
        description="Modify task details, status, priority, or due date."
      >
        <form className="space-y-4" onSubmit={onSaveTask}>
          <div className="space-y-2">
            <Label htmlFor="edit-task-title">Title</Label>
            <Input
              id="edit-task-title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={200}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-task-description">Description</Label>
            <Textarea
              id="edit-task-description"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
              maxLength={5000}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-task-status">Status</Label>
              <select
                id="edit-task-status"
                className="w-full"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
              >
                {statuses.map((value) => (
                  <option key={value} value={value}>
                    {formatLabel(value)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-task-priority">Priority</Label>
              <select
                id="edit-task-priority"
                className="w-full"
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
              >
                {priorities.map((value) => (
                  <option key={value} value={value}>
                    {formatLabel(value)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-task-due">Due date</Label>
            <Input
              id="edit-task-due"
              type="date"
              value={editDueDate}
              onChange={(e) => setEditDueDate(e.target.value)}
            />
          </div>
          {editTaskError ? (
            <p role="alert" className="text-sm text-[var(--danger)]">
              {editTaskError}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setEditingTask(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={savingTask}>
              {savingTask ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete task?"
        description={`"${deleteTarget?.title ?? ''}" will be permanently deleted.`}
        confirmLabel="Delete task"
        busy={deleting}
        onConfirm={() => void onConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
