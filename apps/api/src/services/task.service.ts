import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertCanAccessLinkedRecords, assertRecordAccess, isManager, taskScope } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import { toDate } from '../utils/dates.js';
import type { CreateTaskInput, UpdateTaskInput } from '../validators/task.js';
import type { AuthUser } from '../lib/types.js';

const include = {
  assignee: { select: { id: true, name: true, email: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
  lead: { select: { id: true, firstName: true, lastName: true } },
  deal: { select: { id: true, title: true, stage: true } },
} as const;

export interface TaskQuery {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  order: 'asc' | 'desc';
  status?: Prisma.TaskWhereInput['status'];
  priority?: Prisma.TaskWhereInput['priority'];
  assigneeId?: string;
  overdue?: 'true' | 'false';
  contactId?: string;
  leadId?: string;
  dealId?: string;
}

export async function listTasks(user: AuthUser, query: TaskQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.TaskWhereInput[] = [taskScope(user)];

  if (query.status) filters.push({ status: query.status });
  if (query.priority) filters.push({ priority: query.priority });
  if (query.assigneeId) filters.push({ assigneeId: query.assigneeId });
  if (query.contactId) filters.push({ contactId: query.contactId });
  if (query.leadId) filters.push({ leadId: query.leadId });
  if (query.dealId) filters.push({ dealId: query.dealId });
  if (query.overdue === 'true') {
    filters.push({ dueDate: { lt: new Date() }, status: { not: 'COMPLETED' } });
  }
  if (query.search) {
    filters.push({
      OR: [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.TaskWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.task.findMany({
      where,
      include,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'title', 'dueDate', 'priority', 'status', 'updatedAt'], 'createdAt'),
      skip,
      take,
    }),
    prisma.task.count({ where }),
  ]);

  return { rows, total };
}

export async function getTask(user: AuthUser, id: string) {
  const task = await prisma.task.findUnique({ where: { id }, include });
  if (!task) throw ApiError.notFound('Task');
  assertRecordAccess(user, task.assigneeId);
  return task;
}

export async function createTask(user: AuthUser, input: CreateTaskInput) {
  const assigneeId = isManager(user) ? (input.assigneeId ?? user.id) : user.id;
  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (!assignee || !assignee.isActive) throw ApiError.badRequest('Assignee is not an active employee');
  await assertCanAccessLinkedRecords(prisma, user, input);

  const status = input.status;
  return prisma.task.create({
    data: {
      title: input.title,
      description: input.description ?? null,
      priority: input.priority,
      status,
      dueDate: toDate(input.dueDate) ?? null,
      completedAt: status === 'COMPLETED' ? new Date() : null,
      assigneeId,
      contactId: input.contactId ?? null,
      leadId: input.leadId ?? null,
      dealId: input.dealId ?? null,
    },
    include,
  });
}

export async function updateTask(user: AuthUser, id: string, input: UpdateTaskInput) {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Task');
  assertRecordAccess(user, existing.assigneeId);

  await assertCanAccessLinkedRecords(prisma, user, input);

  const data: Prisma.TaskUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description ?? null;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.dueDate !== undefined) data.dueDate = toDate(input.dueDate) ?? null;
  if (input.contactId !== undefined) data.contact = input.contactId ? { connect: { id: input.contactId } } : { disconnect: true };
  if (input.leadId !== undefined) data.lead = input.leadId ? { connect: { id: input.leadId } } : { disconnect: true };
  if (input.dealId !== undefined) data.deal = input.dealId ? { connect: { id: input.dealId } } : { disconnect: true };
  if (input.status !== undefined) {
    data.status = input.status;
    data.completedAt = input.status === 'COMPLETED' ? (existing.completedAt ?? new Date()) : null;
  }
  if (input.assigneeId !== undefined && isManager(user)) {
    const assignee = await prisma.user.findUnique({ where: { id: input.assigneeId } });
    if (!assignee || !assignee.isActive) throw ApiError.badRequest('Assignee is not an active employee');
    data.assignee = { connect: { id: input.assigneeId } };
  }

  return prisma.task.update({ where: { id }, data, include });
}

export async function setTaskStatus(user: AuthUser, id: string, status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Task');
  assertRecordAccess(user, existing.assigneeId);

  return prisma.task.update({
    where: { id },
    data: {
      status,
      completedAt: status === 'COMPLETED' ? (existing.completedAt ?? new Date()) : null,
    },
    include,
  });
}

export async function deleteTask(user: AuthUser, id: string) {
  const existing = await prisma.task.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Task');
  assertRecordAccess(user, existing.assigneeId);
  await prisma.task.delete({ where: { id } });
  return { id };
}

export async function taskStats(user: AuthUser) {
  const base = taskScope(user);
  const now = new Date();
  const [pending, overdue, completed, dueToday] = await prisma.$transaction([
    prisma.task.count({ where: { AND: [base, { status: { not: 'COMPLETED' } }] } }),
    prisma.task.count({ where: { AND: [base, { status: { not: 'COMPLETED' }, dueDate: { lt: now } }] } }),
    prisma.task.count({ where: { AND: [base, { status: 'COMPLETED' }] } }),
    prisma.task.count({
      where: {
        AND: [
          base,
          { status: { not: 'COMPLETED' } },
          { dueDate: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()), lte: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59) } },
        ],
      },
    }),
  ]);
  return { pending, overdue, completed, dueToday };
}
