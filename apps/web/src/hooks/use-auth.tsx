import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthPayload, Settings, User } from '@/types';
import { api, ApiRequestError } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { setFormatDefaults } from '@/lib/format';
import { useTheme } from './use-theme';

interface AuthContextValue {
  user: User | null;
  settings: Settings | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  canManageUsers: boolean;
  isManager: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  updateSettings: (settings: Settings) => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { setTheme } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [bootstrapped, setBootstrapped] = useState(false);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => {
      try {
        return await api.get<AuthPayload>('/auth/me');
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60_000,
    retry: false,
  });

  useEffect(() => {
    if (meQuery.isSuccess) {
      const payload = meQuery.data;
      setUser(payload?.user ?? null);
      setSettings(payload?.settings ?? null);
      if (payload?.settings) setFormatDefaults(payload.settings.currency, payload.settings.locale);
      if (payload?.user?.theme) setTheme(payload.user.theme as 'light' | 'dark' | 'system');
      setBootstrapped(true);
    }
    if (meQuery.isError) setBootstrapped(true);
  }, [meQuery.isSuccess, meQuery.isError, meQuery.data, setTheme]);

  const login = useCallback(
    async (email: string, password: string) => {
      const payload = await api.post<AuthPayload>('/auth/login', { email, password });
      setUser(payload.user);
      setSettings(payload.settings);
      setFormatDefaults(payload.settings.currency, payload.settings.locale);
      if (payload.user.theme) setTheme(payload.user.theme as 'light' | 'dark' | 'system');
      queryClient.setQueryData(queryKeys.me, payload);
      await queryClient.invalidateQueries();
    },
    [queryClient, setTheme],
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
      setSettings(null);
      queryClient.setQueryData(queryKeys.me, null);
      queryClient.clear();
    }
  }, [queryClient]);

  const refresh = useCallback(async () => {
    const payload = await api.get<AuthPayload>('/auth/me');
    setUser(payload.user);
    setSettings(payload.settings);
    queryClient.setQueryData(queryKeys.me, payload);
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      settings,
      isLoading: !bootstrapped && meQuery.isLoading,
      isAuthenticated: !!user,
      canManageUsers: user?.role === 'ADMIN',
      isManager: user?.role === 'ADMIN' || user?.role === 'SALES_MANAGER',
      login,
      logout,
      updateUser: (next) => setUser((current) => (current ? { ...current, ...next } : next)),
      updateSettings: (next) => {
        setSettings(next);
        setFormatDefaults(next.currency, next.locale);
      },
      refresh,
    }),
    [user, settings, bootstrapped, meQuery.isLoading, login, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
