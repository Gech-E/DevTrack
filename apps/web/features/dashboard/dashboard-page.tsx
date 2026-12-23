'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FolderKanban,
  Target,
} from 'lucide-react';
import type { DashboardSummary } from '@devtrack/shared';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ProgressBar } from '@/components/ui/progress';
import { getErrorMessage, useAuth } from '@/features/auth/auth-provider';
import { api } from '@/lib/api';
import { formatDate, formatLabel, goalStatusVariant, taskPriorityVariant } from '@/lib/labels';

export function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = React.useState<DashboardSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setSummary(await api.getDashboard());
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const firstName = user?.name?.trim().split(/\s+/)[0] || 'there';

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-white/10" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="panel h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel h-56 animate-pulse" />
          <div className="panel h-56 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <div className="panel space-y-4 p-6">
          <p role="alert" className="text-sm text-[var(--danger)]">
            {error ?? 'Unable to load dashboard.'}
          </p>
          <Button variant="secondary" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { counts } = summary;
  const taskCompletionPct =
    counts.totalTasks > 0 ? Math.round((counts.doneTasks / counts.totalTasks) * 100) : 0;

  return (
    <div className="animate-fade-up mx-auto w-full max-w-5xl space-y-8 px-6 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm tracking-[0.2em] text-[var(--accent)] uppercase">Overview</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-2 text-[var(--muted)]">
            Here&apos;s what needs attention across your learning workspace.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link href="/goals">Manage goals</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/projects">Open projects</Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Workspace metrics">
        <div className="panel p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-sm">Projects</span>
            <FolderKanban className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold">{counts.projects}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {counts.inProgressTasks} task{counts.inProgressTasks === 1 ? '' : 's'} in progress
          </p>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-sm">Tasks completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-3xl font-semibold">
            {counts.doneTasks}
            <span className="ml-1 text-base font-normal text-[var(--muted)]">
              / {counts.totalTasks}
            </span>
          </p>
          <ProgressBar value={taskCompletionPct} label="Task completion" className="mt-3" />
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-sm">Overdue tasks</span>
            <AlertTriangle
              className={`h-4 w-4 ${counts.overdueTasks > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'}`}
            />
          </div>
          <p
            className={`mt-3 text-3xl font-semibold ${counts.overdueTasks > 0 ? 'text-[var(--danger)]' : ''}`}
          >
            {counts.overdueTasks}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {counts.todoTasks} to do across projects
          </p>
        </div>

        <div className="panel p-5">
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span className="text-sm">Active goals</span>
            <Target className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold">{counts.activeGoals}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {counts.completedGoals} completed of {counts.totalGoals} total
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel flex flex-col p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <AlertTriangle className="h-4 w-4 text-[var(--danger)]" />
              Overdue tasks
            </h2>
            <span className="text-xs text-[var(--muted)]">{counts.overdueTasks} total</span>
          </div>
          <div className="mt-4 space-y-2.5">
            {summary.overdueTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">
                You&apos;re all caught up — no overdue tasks.
              </p>
            ) : (
              summary.overdueTasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/projects/${task.projectId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-red-400/20 bg-red-950/15 px-4 py-3 transition-colors hover:bg-red-950/25"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{task.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {task.projectName} · Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <Badge variant={taskPriorityVariant(task.priority)}>
                    {formatLabel(task.priority)}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="panel flex flex-col p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
              Due in the next 14 days
            </h2>
          </div>
          <div className="mt-4 space-y-2.5">
            {summary.upcomingTasks.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">
                No upcoming deadlines in the next two weeks.
              </p>
            ) : (
              summary.upcomingTasks.map((task) => (
                <Link
                  key={task.id}
                  href={`/projects/${task.projectId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] px-4 py-3 transition-colors hover:bg-white/[0.06]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{task.title}</p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {task.projectName} · Due {formatDate(task.dueDate)}
                    </p>
                  </div>
                  <Badge variant={taskPriorityVariant(task.priority)}>
                    {formatLabel(task.priority)}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent projects</h2>
            <Link
              href="/projects"
              className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {summary.recentProjects.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">
                No projects yet. Create one to start tracking tasks.
              </p>
            ) : (
              summary.recentProjects.map((project) => {
                const total = project.taskCounts?.total ?? 0;
                const done = project.taskCounts?.done ?? 0;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="block rounded-xl border border-[var(--border)] bg-white/[0.02] p-4 transition-colors hover:bg-white/[0.06]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-medium">{project.name}</p>
                      <span className="shrink-0 text-xs text-[var(--muted)]">
                        {done}/{total} done
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      label={`${project.name} progress`}
                      className="mt-2.5"
                    />
                  </Link>
                );
              })
            )}
          </div>
        </section>

        <section className="panel p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Active learning goals</h2>
            <Link
              href="/goals"
              className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {summary.activeGoals.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--muted)]">
                No active goals right now. Set a learning goal to stay focused.
              </p>
            ) : (
              summary.activeGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-white/[0.02] p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{goal.title}</p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {goal.targetDate ? `Target ${formatDate(goal.targetDate)}` : 'No target date'}
                      {goal.project ? ` · ${goal.project.name}` : ''}
                    </p>
                  </div>
                  <Badge variant={goalStatusVariant(goal.status)}>{formatLabel(goal.status)}</Badge>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
