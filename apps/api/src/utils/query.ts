import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export function paginate(input: Pick<PaginationInput, 'page' | 'pageSize'>) {
  const { page, pageSize } = input;
  return { skip: (page - 1) * pageSize, take: pageSize, page, pageSize };
}

/** Builds a safe orderBy object, only allowing known sortable columns. */
export function orderBy<T extends string>(
  sort: string | undefined,
  order: 'asc' | 'desc',
  allowed: readonly T[],
  fallback: T,
): Record<string, 'asc' | 'desc'> {
  const column = sort && (allowed as readonly string[]).includes(sort) ? sort : fallback;
  return { [column]: order };
}
