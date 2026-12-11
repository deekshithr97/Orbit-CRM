import { api, buildQuery } from '@/lib/api';
import type { Deal, DealStage, PipelineData } from '@/types';

export interface DealListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  stage?: string;
  ownerId?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const dealsService = {
  list(params: DealListParams) {
    return api.paginated<Deal>(
      `/deals${buildQuery({
        ...params,
        stage: params.stage === 'ALL' ? undefined : params.stage,
        ownerId: params.ownerId === 'ALL' ? undefined : params.ownerId,
      })}`,
    );
  },
  get(id: string) {
    return api.get<Deal>(`/deals/${id}`);
  },
  pipeline() {
    return api.get<PipelineData>('/deals/pipeline');
  },
  create(payload: Record<string, unknown>) {
    return api.post<Deal>('/deals', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Deal>(`/deals/${id}`, payload);
  },
  changeStage(id: string, stage: DealStage, lostReason?: string) {
    return api.patch<Deal>(`/deals/${id}/stage`, { stage, lostReason });
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/deals/${id}`);
  },
};
