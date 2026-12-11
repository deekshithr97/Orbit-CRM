import { api, buildQuery } from '@/lib/api';
import type { User } from '@/types';

export interface UserListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  role?: string;
  isActive?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const usersService = {
  list(params: UserListParams) {
    return api.paginated<User>(
      `/users${buildQuery({
        ...params,
        role: params.role === 'ALL' ? undefined : params.role,
        isActive: params.isActive === 'ALL' ? undefined : params.isActive,
      })}`,
    );
  },
  create(payload: Record<string, unknown>) {
    return api.post<User>('/users', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<User>(`/users/${id}`, payload);
  },
  deactivate(id: string) {
    return api.post<User>(`/users/${id}/deactivate`);
  },
};
