import { api, buildQuery } from '@/lib/api';
import type { Contact, Paginated } from '@/types';

export interface ContactListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  ownerId?: string;
  companyId?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const contactsService = {
  list(params: ContactListParams) {
    return api.paginated<Contact>(`/contacts${buildQuery({ ...params, status: params.status === 'ALL' ? undefined : params.status, ownerId: params.ownerId === 'ALL' ? undefined : params.ownerId })}`);
  },
  get(id: string) {
    return api.get<Contact>(`/contacts/${id}`);
  },
  create(payload: Record<string, unknown>) {
    return api.post<Contact>('/contacts', payload);
  },
  update(id: string, payload: Record<string, unknown>) {
    return api.patch<Contact>(`/contacts/${id}`, payload);
  },
  remove(id: string) {
    return api.delete<{ id: string }>(`/contacts/${id}`);
  },
};

export type ContactPaged = Paginated<Contact>;
