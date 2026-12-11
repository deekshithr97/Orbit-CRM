import { api, buildQuery } from '@/lib/api';
import type { Company, Paginated } from '@/types';

export interface CompanyListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  industry?: string;
  ownerId?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const companiesService = {
  list(params: CompanyListParams) {
    return api.paginated<Company>(
      `/companies${buildQuery({
        ...params,
        industry: params.industry === 'ALL' ? undefined : params.industry,
        ownerId: params.ownerId === 'ALL' ? undefined : params.ownerId,
      })}`,
    );
  },
  get(id: string) {
    return api.get<Company>(`/companies/${id}`);
  },
  create(payload: Record<string, unknown>) {
    return api.post<Company>('/companies', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Company>(`/companies/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/companies/${id}`);
  },
};

export type CompanyPaged = Paginated<Company>;
