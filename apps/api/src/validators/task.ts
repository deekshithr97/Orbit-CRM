import { z } from 'zod';
import { paginationSchema } from '../utils/query.js';

export const taskPriorityEnum = z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']);
export const taskStatusEnum = z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']);

const baseTask = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(200),
  description: z.string().trim().max(2000).nullish(),
  priority: taskPriorityEnum.default('MEDIUM'),
  status: taskStatusEnum.default('TODO'),
  dueDate: z.string().nullish(),
  assigneeId: z.string().optional(),
  contactId: z.string().nullish(),
  leadId: z.string().nullish(),
  dealId: z.string().nullish(),
});

export const createTaskSchema = baseTask;
export const updateTaskSchema = baseTask.partial();

export const taskStatusSchema = z.object({ status: taskStatusEnum });

export const taskQuerySchema = paginationSchema.extend({
  status: taskStatusEnum.optional(),
  priority: taskPriorityEnum.optional(),
  assigneeId: z.string().optional(),
  overdue: z.enum(['true', 'false']).optional(),
  contactId: z.string().optional(),
  leadId: z.string().optional(),
  dealId: z.string().optional(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
