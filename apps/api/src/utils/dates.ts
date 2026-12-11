import { ApiError } from './api-error.js';

/** Converts an optional ISO date string into a Date, null or undefined. */
export function toDate(value?: string | null): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw ApiError.badRequest('Invalid date value');
  return date;
}

export function parseRange(from?: string, to?: string): { from?: Date; to?: Date } {
  if (!from && !to) return {};
  const f = from ? new Date(from) : undefined;
  const t = to ? new Date(to) : undefined;
  if (t) t.setUTCHours(23, 59, 59, 999);
  return { from: f, to: t };
}

/** Builds a YYYY-MM key for a date. */
export function monthKey(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

/** Turns a YYYY-MM key into a short label such as "Jan 26". */
export function monthLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

/** Builds an ordered list of YYYY-MM keys between two dates (inclusive). */
export function monthSeries(from: Date, to: Date): string[] {
  const keys: string[] = [];
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 1));
  while (cursor <= end && keys.length < 60) {
    keys.push(monthKey(cursor));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return keys;
}
