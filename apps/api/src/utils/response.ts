import type { Response } from 'express';

/**
 * Recursively converts Prisma Decimal values and Date objects to JSON safe primitives.
 * Decimal detection uses duck typing because Prisma ships its own decimal build.
 */
export function serialize(value: unknown): unknown {
  if (value === null || value === undefined) return value;

  if (typeof value === 'object') {
    const candidate = value as { toNumber?: unknown; toFixed?: unknown };
    if (typeof candidate.toNumber === 'function' && typeof candidate.toFixed === 'function') {
      return (candidate.toNumber as () => number)();
    }
    if (value instanceof Date) return value.toISOString();
    if (Array.isArray(value)) return value.map(serialize);

    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      out[key] = serialize(val);
    }
    return out;
  }

  return value;
}

export interface Meta {
  page?: number;
  pageSize?: number;
  total?: number;
  totalPages?: number;
  [key: string]: unknown;
}

export function ok<T>(res: Response, data: T, meta?: Meta, status = 200): void {
  res.status(status).json({
    success: true,
    data: serialize(data),
    ...(meta ? { meta: serialize(meta) } : {}),
  });
}

export function created<T>(res: Response, data: T, meta?: Meta): void {
  ok(res, data, meta, 201);
}

export function paginated<T>(res: Response, rows: T[], page: number, pageSize: number, total: number) {
  ok(res, rows, {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}
