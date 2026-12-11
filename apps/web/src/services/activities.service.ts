import { api, buildQuery } from '@/lib/api';
import type { Activity } from '@/types';

export interface ActivityListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  type?: string;
  userId?: string;
  contactId?: string;
  companyId?: string;
  leadId?: string;
  dealId?: string;
  from?: string;
  to?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const activitiesService = {
  list(params: ActivityListParams) {
    return api.paginated<Activity>(
      `/activities${buildQuery({
        ...params,
        type: params.type === 'ALL' ? undefined : params.type,
        userId: params.userId === 'ALL' ? undefined : params.userId,
      })}`,
    );
  },
  create(payload: Record<string, unknown>) {
    return api.post<Activity>('/activities', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Activity>(`/activities/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/activities/${id}`);
  },
};
