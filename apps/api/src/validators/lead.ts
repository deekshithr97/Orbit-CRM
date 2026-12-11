import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const leadStatusEnum = z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED']);
export const leadSourceEnum = z.enum([
  'WEBSITE',
  'REFERRAL',
  'COLD_CALL',
  'EMAIL_CAMPAIGN',
  'SOCIAL',
  'EVENT',
  'PARTNER',
  'OTHER',
]);

const baseLead = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.email('Enter a valid email address').max(200),
  phone: z.string().trim().max(40).nullish(),
  companyName: z.string().trim().max(160).nullish(),
  jobTitle: z.string().trim().max(120).nullish(),
  source: leadSourceEnum.default('OTHER'),
  status: leadStatusEnum.default('NEW'),
  value: z.coerce.number().min(0).max(1e15).default(0),
  notes: z.string().trim().max(5000).nullish(),
  ownerId: z.string().nullish(),
});

export const createLeadSchema = baseLead;
export const updateLeadSchema = baseLead.partial();

export const leadQuerySchema = paginationSchema.extend({
  status: leadStatusEnum.optional(),
  source: leadSourceEnum.optional(),
  ownerId: z.string().optional(),
});

export const convertLeadSchema = z.object({
  createDeal: z.boolean().default(false),
  dealTitle: z.string().trim().max(160).optional(),
  dealValue: z.coerce.number().min(0).max(1e15).optional(),
  dealStage: z.enum(['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION']).default('QUALIFICATION'),
  expectedCloseDate: z.string().optional(),
  contactStatus: z.enum(['ACTIVE', 'PROSPECT', 'INACTIVE']).default('ACTIVE'),
  companyId: z.string().optional(),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type LeadQuery = z.infer<typeof leadQuerySchema>;
export type ConvertLeadInput = z.infer<typeof convertLeadSchema>;
