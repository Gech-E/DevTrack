import type {
  AuthResponse,
  AuthUser,
  DashboardSummary,
  LearningGoal,
  LearningGoalStatus,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  UpdateProfileInput,
} from '@devtrack/shared';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3001');

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  retry?: boolean;
};

let refreshPromise: Promise<boolean> | null = null;

async function tryRefresh(): Promise<boolean> {
  try {
    const response = await fetch(`${API_BASE}/api/v1/auth/refresh`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      credentials: 'include',
    });

    return response.ok;
  } catch {
    return false;
  }
}

function buildQuery(
  params?: Record<string, string | number | undefined>,
): string {
  if (!params) return '';

  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && String(value).trim() !== '') {
      query.set(key, String(value).trim());
    }
  }

  const encoded = query.toString();

  return encoded ? `?${encoded}` : '';
}

async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}/api/v1${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.body !== undefined
        ? JSON.stringify(options.body)
        : undefined,
    credentials: 'include',
  });

  if (
    response.status === 401 &&
    options.auth !== false &&
    options.retry !== false &&
    path !== '/auth/refresh'
  ) {
    refreshPromise ??= tryRefresh().finally(() => {
      refreshPromise = null;
    });

    const refreshed = await refreshPromise;

    if (refreshed) {
      return request<T>(path, {
        ...options,
        retry: false,
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = (await response.json().catch(() => null)) as {
    message?: string | string[];
  } | null;

  if (!response.ok) {
    const message = Array.isArray(payload?.message)
      ? payload.message.join(', ')
      : (payload?.message ?? `Request failed (${response.status})`);

    throw new ApiError(message, response.status);
  }

  return payload as T;
}

export type RegisterInput = {
  email: string;
  password: string;
  name: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};

export type DeleteAccountInput = {
  password: string;
};

export type ForgotPasswordInput = {
  email: string;
};

export type ResetPasswordInput = {
  token: string;
  password: string;
};

export type ListProjectsParams = {
  search?: string;
  limit?: number;
  offset?: number;
};

export type CreateProjectInput = {
  name: string;
  description?: string;
};

export type UpdateProjectInput = {
  name?: string;
  description?: string | null;
};

export type ListTasksParams = {
  status?: TaskStatus;
  priority?: TaskPriority;
  search?: string;
  limit?: number;
  offset?: number;
};

export type CreateTaskInput = {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string;
};

export type UpdateTaskInput = {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
};

export type ListGoalsParams = {
  status?: LearningGoalStatus;
  projectId?: string;
  search?: string;
  limit?: number;
  offset?: number;
};

export type CreateGoalInput = {
  title: string;
  description?: string;
  status?: LearningGoalStatus;
  targetDate?: string;
  projectId?: string | null;
};

export type UpdateGoalInput = {
  title?: string;
  description?: string | null;
  status?: LearningGoalStatus;
  targetDate?: string | null;
  projectId?: string | null;
};

export const api = {
  register: (input: RegisterInput) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: input,
      auth: false,
    }),

  login: (input: LoginInput) =>
    request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      auth: false,
    }),

  refresh: () =>
    request<{ ok: true }>('/auth/refresh', {
      method: 'POST',
      auth: false,
    }),

  logout: () =>
    request<void>('/auth/logout', {
      method: 'POST',
      auth: false,
    }),

  forgotPassword: (input: ForgotPasswordInput) =>
    request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: input,
      auth: false,
    }),

  resetPassword: (input: ResetPasswordInput) =>
    request<void>('/auth/reset-password', {
      method: 'POST',
      body: input,
      auth: false,
    }),

  me: () => request<AuthUser>('/auth/me'),

  updateProfile: (input: UpdateProfileInput) =>
    request<AuthUser>('/auth/me', {
      method: 'PATCH',
      body: input,
    }),

  changePassword: (input: ChangePasswordInput) =>
    request<{ ok: true }>('/auth/change-password', {
      method: 'POST',
      body: input,
    }),

  deleteAccount: (input: DeleteAccountInput) =>
    request<void>('/auth/me', {
      method: 'DELETE',
      body: input,
    }),

  getDashboard: () => request<DashboardSummary>('/dashboard'),

  listProjects: (params?: ListProjectsParams) =>
    request<Project[]>(`/projects${buildQuery(params)}`),

  getProject: (id: string) =>
    request<Project>(`/projects/${id}`),

  createProject: (input: CreateProjectInput) =>
    request<Project>('/projects', {
      method: 'POST',
      body: input,
    }),

  updateProject: (id: string, input: UpdateProjectInput) =>
    request<Project>(`/projects/${id}`, {
      method: 'PATCH',
      body: input,
    }),

  deleteProject: (id: string) =>
    request<void>(`/projects/${id}`, {
      method: 'DELETE',
    }),

  listTasks: (projectId: string, params?: ListTasksParams) =>
    request<Task[]>(
      `/projects/${projectId}/tasks${buildQuery(params)}`,
    ),

  createTask: (projectId: string, input: CreateTaskInput) =>
    request<Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: input,
    }),

  updateTask: (
    projectId: string,
    taskId: string,
    input: UpdateTaskInput,
  ) =>
    request<Task>(
      `/projects/${projectId}/tasks/${taskId}`,
      {
        method: 'PATCH',
        body: input,
      },
    ),

  deleteTask: (projectId: string, taskId: string) =>
    request<void>(
      `/projects/${projectId}/tasks/${taskId}`,
      {
        method: 'DELETE',
      },
    ),

  listGoals: (params?: ListGoalsParams) =>
    request<LearningGoal[]>(
      `/goals${buildQuery(params)}`,
    ),

  createGoal: (input: CreateGoalInput) =>
    request<LearningGoal>('/goals', {
      method: 'POST',
      body: input,
    }),

  updateGoal: (id: string, input: UpdateGoalInput) =>
    request<LearningGoal>(`/goals/${id}`, {
      method: 'PATCH',
      body: input,
    }),

  deleteGoal: (id: string) =>
    request<void>(`/goals/${id}`, {
      method: 'DELETE',
    }),
};