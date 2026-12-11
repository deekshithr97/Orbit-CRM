import { api, buildQuery } from '@/lib/api';
import type { Task, TaskStats } from '@/types';

export interface TaskListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
  overdue?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const tasksService = {
  list(params: TaskListParams) {
    return api.paginated<Task>(
      `/tasks${buildQuery({
        ...params,
        status: params.status === 'ALL' ? undefined : params.status,
        priority: params.priority === 'ALL' ? undefined : params.priority,
        assigneeId: params.assigneeId === 'ALL' ? undefined : params.assigneeId,
        overdue: params.overdue === 'true' ? 'true' : undefined,
      })}`,
    );
  },
  stats() {
    return api.get<TaskStats>('/tasks/stats');
  },
  create(payload: Record<string, unknown>) {
    return api.post<Task>('/tasks', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Task>(`/tasks/${id}`, payload);
  },
  setStatus(id: string, status: string) {
    return api.patch<Task>(`/tasks/${id}/status`, { status });
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/tasks/${id}`);
  },
};
