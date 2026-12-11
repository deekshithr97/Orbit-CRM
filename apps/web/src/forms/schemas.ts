import { z } from 'zod';

const optionalText = z.string().trim().optional();
const optionalNumber = z.coerce.number().min(0, 'Must be zero or more').optional();

const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email address');

export const contactFormSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email,
  phone: optionalText,
  jobTitle: optionalText,
  location: optionalText,
  status: z.enum(['ACTIVE', 'PROSPECT', 'INACTIVE']),
  companyId: z.string().optional(),
  ownerId: z.string().optional(),
});
export type ContactFormValues = z.infer<typeof contactFormSchema>;

export const companyFormSchema = z.object({
  name: z.string().trim().min(1, 'Company name is required'),
  industry: optionalText,
  website: optionalText,
  phone: optionalText,
  address: optionalText,
  employeeCount: optionalNumber,
  annualRevenue: optionalNumber,
  description: optionalText,
  ownerId: z.string().optional(),
});
export type CompanyFormValues = z.infer<typeof companyFormSchema>;

export const leadFormSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email,
  phone: optionalText,
  companyName: optionalText,
  jobTitle: optionalText,
  source: z.enum(['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL', 'EVENT', 'PARTNER', 'OTHER']),
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'UNQUALIFIED']),
  value: z.coerce.number().min(0),
  notes: optionalText,
  ownerId: z.string().optional(),
});
export type LeadFormValues = z.infer<typeof leadFormSchema>;

export const dealFormSchema = z.object({
  title: z.string().trim().min(1, 'Deal title is required'),
  value: z.coerce.number().min(0),
  stage: z.enum(['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']),
  expectedCloseDate: optionalText,
  contactId: z.string().optional(),
  companyId: z.string().optional(),
  ownerId: z.string().optional(),
  lostReason: optionalText,
});
export type DealFormValues = z.infer<typeof dealFormSchema>;

export const convertLeadSchema = z.object({
  createDeal: z.boolean(),
  dealTitle: optionalText,
  dealValue: optionalNumber,
  dealStage: z.enum(['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION']),
  expectedCloseDate: optionalText,
  contactStatus: z.enum(['ACTIVE', 'PROSPECT', 'INACTIVE']),
  companyId: z.string().optional(),
});
export type ConvertLeadValues = z.infer<typeof convertLeadSchema>;

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required'),
  description: optionalText,
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']),
  dueDate: optionalText,
  assigneeId: z.string().optional(),
  contactId: z.string().optional(),
  leadId: z.string().optional(),
  dealId: z.string().optional(),
});
export type TaskFormValues = z.infer<typeof taskFormSchema>;

export const activityFormSchema = z.object({
  type: z.enum(['CALL', 'EMAIL', 'MEETING', 'NOTE']),
  subject: z.string().trim().min(1, 'Subject is required'),
  description: optionalText,
  occurredAt: optionalText,
  contactId: z.string().optional(),
  companyId: z.string().optional(),
  leadId: z.string().optional(),
  dealId: z.string().optional(),
});
export type ActivityFormValues = z.infer<typeof activityFormSchema>;

export const userFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email,
  password: z.string().optional(),
  role: z.enum(['ADMIN', 'SALES_MANAGER', 'SALES_REP']),
  jobTitle: optionalText,
  phone: optionalText,
  isActive: z.boolean(),
});
export type UserFormValues = z.infer<typeof userFormSchema>;
