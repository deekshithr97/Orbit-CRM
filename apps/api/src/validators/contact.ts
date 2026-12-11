import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const contactStatusEnum = z.enum(['ACTIVE', 'PROSPECT', 'INACTIVE']);

const baseContact = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(80),
  lastName: z.string().trim().min(1, 'Last name is required').max(80),
  email: z.email('Enter a valid email address').max(200),
  phone: z.string().trim().max(40).nullish(),
  jobTitle: z.string().trim().max(120).nullish(),
  location: z.string().trim().max(160).nullish(),
  status: contactStatusEnum.default('PROSPECT'),
  companyId: z.string().nullish(),
  ownerId: z.string().nullish(),
});

export const createContactSchema = baseContact;
export const updateContactSchema = baseContact.partial();

export const contactQuerySchema = paginationSchema.extend({
  status: contactStatusEnum.optional(),
  companyId: z.string().optional(),
  ownerId: z.string().optional(),
});

export type CreateContactInput = z.infer<typeof createContactSchema>;
export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type ContactQuery = z.infer<typeof contactQuerySchema>;
