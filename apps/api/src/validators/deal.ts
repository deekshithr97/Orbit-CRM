import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const dealStageEnum = z.enum(['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']);

const baseDeal = z.object({
  title: z.string().trim().min(1, 'Deal title is required').max(160),
  value: z.coerce.number().min(0).max(1e15).default(0),
  stage: dealStageEnum.default('QUALIFICATION'),
  expectedCloseDate: z.string().nullish(),
  lostReason: z.string().trim().max(500).nullish(),
  contactId: z.string().nullish(),
  companyId: z.string().nullish(),
  ownerId: z.string().nullish(),
});

export const createDealSchema = baseDeal;
export const updateDealSchema = baseDeal.partial();

export const dealQuerySchema = paginationSchema.extend({
  stage: dealStageEnum.optional(),
  ownerId: z.string().optional(),
  companyId: z.string().optional(),
  contactId: z.string().optional(),
});

export const stageChangeSchema = z.object({
  stage: dealStageEnum,
  lostReason: z.string().trim().max(500).nullish(),
});

export type CreateDealInput = z.infer<typeof createDealSchema>;
export type UpdateDealInput = z.infer<typeof updateDealSchema>;
