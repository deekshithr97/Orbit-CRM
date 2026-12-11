import { z } from 'zod';

export const idParamSchema = z.object({ id: z.string().min(1, 'Id is required') });

export const addressSchema = z.object({
  contactId: z.string().nullish(),
  companyId: z.string().nullish(),
  leadId: z.string().nullish(),
  dealId: z.string().nullish(),
});

export const noteSchema = z
  .object({ body: z.string().trim().min(1, 'Note cannot be empty').max(5000) })
  .merge(addressSchema);
