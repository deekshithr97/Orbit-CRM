import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

const baseCompany = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(160),
  industry: z.string().trim().max(100).nullish(),
  website: z.string().trim().max(200).nullish(),
  phone: z.string().trim().max(40).nullish(),
  address: z.string().trim().max(300).nullish(),
  employeeCount: z.coerce.number().int().min(0).max(10_000_000).nullish(),
  annualRevenue: z.coerce.number().min(0).max(1e15).nullish(),
  description: z.string().trim().max(2000).nullish(),
  ownerId: z.string().nullish(),
});

export const createCompanySchema = baseCompany;
export const updateCompanySchema = baseCompany.partial();

export const companyQuerySchema = paginationSchema.extend({
  industry: z.string().optional(),
  ownerId: z.string().optional(),
});

export type CreateCompanyInput = z.infer<typeof createCompanySchema>;
export type UpdateCompanyInput = z.infer<typeof updateCompanySchema>;
export type CompanyQuery = z.infer<typeof companyQuerySchema>;
