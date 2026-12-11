import { api, buildQuery } from '@/lib/api';
import type { DashboardData, ReportData, Settings } from '@/types';

export interface RangeParams {
  from?: string;
  to?: string;
}

export const insightsService = {
  dashboard(range: RangeParams) {
    return api.get<DashboardData>(`/dashboard${buildQuery({ from: range.from, to: range.to })}`);
  },
  report(type: string, range: RangeParams) {
    return api.get<ReportData>(`/reports/${type}${buildQuery({ from: range.from, to: range.to })}`);
  },
  exportReport(type: string, range: RangeParams) {
    return api.downloadFile(
      `/reports/${type}/export${buildQuery({ from: range.from, to: range.to })}`,
      `orbit-${type}-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  },
  getSettings() {
    return api.get<Settings>('/settings');
  },
  updateSettings(payload: Record<string, unknown>) {
    return api.patch<Settings>('/settings', payload);
  },
  updateProfile(payload: Record<string, unknown>) {
    return api.patch('/settings/profile', payload);
  },
  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return api.post('/auth/me/password', payload);
  },
};
