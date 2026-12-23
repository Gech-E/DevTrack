import { LearningGoalStatus, TaskPriority, TaskStatus } from '@devtrack/shared';

export function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatGoalStatus(status: string): string {
  return formatLabel(status);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function dateInputToIso(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return new Date(`${trimmed}T12:00:00.000Z`).toISOString();
}

export function isOverdue(iso: string | null | undefined, completed = false): boolean {
  if (!iso || completed) return false;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  return date.getTime() < Date.now();
}

export function taskStatusVariant(
  status: TaskStatus,
): 'default' | 'accent' | 'warning' | 'success' {
  switch (status) {
    case TaskStatus.DONE:
      return 'success';
    case TaskStatus.IN_PROGRESS:
      return 'accent';
    default:
      return 'default';
  }
}

export function taskPriorityVariant(priority: TaskPriority): 'default' | 'warning' | 'danger' {
  switch (priority) {
    case TaskPriority.HIGH:
      return 'danger';
    case TaskPriority.MEDIUM:
      return 'warning';
    default:
      return 'default';
  }
}

export function goalStatusVariant(status: LearningGoalStatus): 'default' | 'accent' | 'success' {
  switch (status) {
    case LearningGoalStatus.COMPLETED:
      return 'success';
    case LearningGoalStatus.ACTIVE:
      return 'accent';
    default:
      return 'default';
  }
}
