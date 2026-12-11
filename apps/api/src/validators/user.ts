import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const roleEnum = z.enum(['ADMIN', 'SALES_MANAGER', 'SALES_REP']);

// Min 12 chars with upper, lower, digit and symbol. Seed/test passwords
// come from SEED_ADMIN_PASSWORD / SEED_DEMO_PASSWORD and must satisfy this rule.
export const passwordPolicy = z
  .string()
  .min(12, 'Use at least 12 characters')
  .max(128)
  .regex(/[a-z]/, 'Add a lowercase letter')
  .regex(/[A-Z]/, 'Add an uppercase letter')
  .regex(/\d/, 'Add a number')
  .regex(/[^A-Za-z0-9]/, 'Add a symbol');

const baseUser = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.email('Enter a valid email address').max(200),
  password: passwordPolicy,
  role: roleEnum.default('SALES_REP'),
  jobTitle: z.string().trim().max(120).nullish(),
  phone: z.string().trim().max(40).nullish(),
});

export const createUserSchema = baseUser;
export const updateUserSchema = baseUser.partial().extend({
  isActive: z.boolean().optional(),
});

export const userQuerySchema = paginationSchema.extend({
  role: roleEnum.optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export const settingsSchema = z.object({
  companyName: z.string().trim().min(1).max(160).optional(),
  companyEmail: z.string().trim().max(200).nullish(),
  companyPhone: z.string().trim().max(40).nullish(),
  companyAddress: z.string().trim().max(300).nullish(),
  website: z.string().trim().max(200).nullish(),
  currency: z.string().trim().length(3, 'Use a 3 letter currency code').optional(),
  locale: z.string().trim().min(2).max(20).optional(),
  timezone: z.string().trim().max(60).optional(),
  dateFormat: z.string().trim().max(30).optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  jobTitle: z.string().trim().max(120).nullish(),
  phone: z.string().trim().max(40).nullish(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
});
