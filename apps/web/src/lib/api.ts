import type { Paginated, PaginatedMeta } from '@/types';

const API_BASE = import.meta.env.VITE_API_URL?.replace(/\/$/, '') || '/api/v1';
const CSRF_COOKIE = 'orbit_csrf';

export class ApiRequestError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: PaginatedMeta;
  error?: { code: string; message: string; details?: unknown };
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

let csrfPromise: Promise<void> | null = null;

async function ensureCsrf(): Promise<string> {
  let token = readCookie(CSRF_COOKIE);
  if (token) return token;

  if (!csrfPromise) {
    csrfPromise = fetch(`${API_BASE}/auth/csrf`, { credentials: 'include' })
      .then(() => undefined)
      .finally(() => {
        csrfPromise = null;
      });
  }
  await csrfPromise;
  token = readCookie(CSRF_COOKIE);
  return token ?? '';
}

async function request<T>(path: string, init: RequestInit = {}): Promise<Envelope<T>> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);

  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    headers.set('x-csrf-token', await ensureCsrf());
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    method,
    headers,
    credentials: 'include',
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? ((await response.json()) as Envelope<T>) : null;

  if (!response.ok || !payload?.success) {
    const message = payload?.error?.message ?? `Request failed with status ${response.status}`;
    throw new ApiRequestError(response.status, payload?.error?.code ?? 'REQUEST_FAILED', message, payload?.error?.details);
  }

  return payload;
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path).then((r) => r.data);
  },
  async paginated<T>(path: string): Promise<Paginated<T>> {
    const envelope = await request<T[]>(path);
    return {
      data: envelope.data,
      meta: envelope.meta ?? { page: 1, pageSize: envelope.data.length, total: envelope.data.length, totalPages: 1 },
    };
  },
  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }).then((r) => r.data);
  },
  patch<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }).then((r) => r.data);
  },
  delete<T>(path: string): Promise<T> {
    return request<T>(path, { method: 'DELETE' }).then((r) => r.data);
  },
  /** Downloads a CSV from an authenticated endpoint and triggers the browser save. */
  async downloadFile(path: string, filename: string): Promise<void> {
    const response = await fetch(`${API_BASE}${path}`, { credentials: 'include' });
    if (!response.ok) throw new ApiRequestError(response.status, 'DOWNLOAD_FAILED', 'Could not export this report');
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },
};

export function buildQuery(params: Record<string, string | number | undefined | null | boolean>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong';
}
