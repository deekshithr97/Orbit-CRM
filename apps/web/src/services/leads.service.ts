import { api, buildQuery } from '@/lib/api';
import type { Contact, Deal, Lead } from '@/types';

export interface LeadListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  source?: string;
  ownerId?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface ConvertLeadPayload {
  createDeal: boolean;
  dealTitle?: string;
  dealValue?: number;
  dealStage?: string;
  expectedCloseDate?: string;
  contactStatus?: string;
  companyId?: string;
}

export const leadsService = {
  list(params: LeadListParams) {
    return api.paginated<Lead>(
      `/leads${buildQuery({
        ...params,
        status: params.status === 'ALL' ? undefined : params.status,
        source: params.source === 'ALL' ? undefined : params.source,
        ownerId: params.ownerId === 'ALL' ? undefined : params.ownerId,
      })}`,
    );
  },
  get(id: string) {
    return api.get<Lead>(`/leads/${id}`);
  },
  create(payload: Record<string, unknown>) {
    return api.post<Lead>('/leads', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Lead>(`/leads/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/leads/${id}`);
  },
  convert(id: string, payload: ConvertLeadPayload) {
    return api.post<{ lead: Lead; contact: Contact; deal: Deal | null }>(`/leads/${id}/convert`, payload);
  },
};
