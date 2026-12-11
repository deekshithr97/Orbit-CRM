import { QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from './api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiRequestError && error.status < 500) return false;
        return failureCount < 1;
      },
    },
    mutations: {
      retry: 0,
    },
  },
});

export const queryKeys = {
  me: ['auth', 'me'] as const,
  options: ['meta', 'options'] as const,
  dashboard: (range: { from: string; to: string }) => ['dashboard', range] as const,
  contacts: (params: Record<string, unknown>) => ['contacts', params] as const,
  contact: (id: string) => ['contact', id] as const,
  companies: (params: Record<string, unknown>) => ['companies', params] as const,
  company: (id: string) => ['company', id] as const,
  leads: (params: Record<string, unknown>) => ['leads', params] as const,
  lead: (id: string) => ['lead', id] as const,
  deals: (params: Record<string, unknown>) => ['deals', params] as const,
  deal: (id: string) => ['deal', id] as const,
  pipeline: ['pipeline'] as const,
  tasks: (params: Record<string, unknown>) => ['tasks', params] as const,
  taskStats: ['tasks', 'stats'] as const,
  activities: (params: Record<string, unknown>) => ['activities', params] as const,
  users: (params: Record<string, unknown>) => ['users', params] as const,
  user: (id: string) => ['user', id] as const,
  report: (type: string, range: { from: string; to: string }) => ['report', type, range] as const,
  settings: ['settings'] as const,
};
