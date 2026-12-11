import { zodResolver } from '@hookform/resolvers/zod';
import type { FieldValues, Resolver } from 'react-hook-form';
import type { z } from 'zod';

/**
 * Zod 4 coercing schemas accept unknown input (strings from form fields).
 * React Hook Form only needs the output type, so this thin wrapper keeps both
 * sides happy without loosening validation.
 */
export function formResolver<Values extends FieldValues>(schema: z.ZodType<Values>): Resolver<Values> {
  return zodResolver(schema as never) as unknown as Resolver<Values>;
}
