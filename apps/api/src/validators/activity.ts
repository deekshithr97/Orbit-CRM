import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const activityTypeEnum = z.enum(['CALL', 'EMAIL', 'MEETING', 'NOTE']);

const baseActivity = z.object({
  type: activityTypeEnum,
  subject: z.string().trim().min(1, 'Subject is required').max(200),
  description: z.string().trim().max(3000).nullish(),
  occurredAt: z.string().optional(),
  contactId: z.string().nullish(),
  companyId: z.string().nullish(),
  leadId: z.string().nullish(),
  dealId: z.string().nullish(),
});

export const createActivitySchema = baseActivity;
export const updateActivitySchema = baseActivity.partial();

export const activityQuerySchema = paginationSchema.extend({
  type: activityTypeEnum.optional(),
  userId: z.string().optional(),
  contactId: z.string().optional(),
  companyId: z.string().optional(),
  leadId: z.string().optional(),
  dealId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
