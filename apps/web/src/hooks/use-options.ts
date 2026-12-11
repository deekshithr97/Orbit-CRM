import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { OptionsPayload } from '@/types';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';

export function useOptions() {
  const query = useQuery({
    queryKey: queryKeys.options,
    queryFn: () => api.get<OptionsPayload>('/meta/options'),
    staleTime: 60_000,
  });

  const data = query.data;
  return {
    ...query,
    users: data?.users ?? [],
    companies: data?.companies ?? [],
    contacts: data?.contacts ?? [],
    leads: data?.leads ?? [],
    deals: data?.deals ?? [],
    industries: data?.industries ?? [],
  };
}

export function useDebounced<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
