import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { activityScope, assertCanAccessLinkedRecords, assertRecordAccess, isManager } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import { parseRange } from '../utils/dates.js';
import type { CreateActivityInput, UpdateActivityInput } from '../validators/activity.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude } from './selects.js';

export interface ActivityQuery {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  order: 'asc' | 'desc';
  type?: Prisma.ActivityWhereInput['type'];
  userId?: string;
  contactId?: string;
  companyId?: string;
  leadId?: string;
  dealId?: string;
  from?: string;
  to?: string;
}

export async function listActivities(user: AuthUser, query: ActivityQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.ActivityWhereInput[] = [activityScope(user)];

  if (query.type) filters.push({ type: query.type });
  if (query.userId) filters.push({ userId: query.userId });
  if (query.contactId) filters.push({ contactId: query.contactId });
  if (query.companyId) filters.push({ companyId: query.companyId });
  if (query.leadId) filters.push({ leadId: query.leadId });
  if (query.dealId) filters.push({ dealId: query.dealId });
  const range = parseRange(query.from, query.to);
  if (range.from || range.to) {
    filters.push({ occurredAt: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } });
  }
  if (query.search) {
    filters.push({
      OR: [
        { subject: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.ActivityWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.activity.findMany({
      where,
      include: activityInclude,
      orderBy: orderBy(query.sort, query.order, ['occurredAt', 'createdAt', 'subject', 'type'], 'occurredAt'),
      skip,
      take,
    }),
    prisma.activity.count({ where }),
  ]);

  return { rows, total };
}

export async function createActivity(user: AuthUser, input: CreateActivityInput & { userId?: string }) {
  const userId = isManager(user) && input.userId ? input.userId : user.id;
  const target = input.contactId ?? input.companyId ?? input.leadId ?? input.dealId;
  if (!target) throw ApiError.badRequest('Select a record to attach this activity to');
  await assertCanAccessLinkedRecords(prisma, user, input);


  return prisma.activity.create({
    data: {
      type: input.type,
      subject: input.subject,
      description: input.description ?? null,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
      userId,
      contactId: input.contactId ?? null,
      companyId: input.companyId ?? null,
      leadId: input.leadId ?? null,
      dealId: input.dealId ?? null,
    },
    include: activityInclude,
  });
}

export async function updateActivity(user: AuthUser, id: string, input: UpdateActivityInput) {
  const existing = await prisma.activity.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Activity');
  assertRecordAccess(user, existing.userId);

  await assertCanAccessLinkedRecords(prisma, user, input);

  const data: Prisma.ActivityUpdateInput = {};
  if (input.type !== undefined) data.type = input.type;
  if (input.subject !== undefined) data.subject = input.subject;
  if (input.description !== undefined) data.description = input.description ?? null;
  if (input.occurredAt !== undefined) data.occurredAt = new Date(input.occurredAt);
  if (input.contactId !== undefined) data.contact = input.contactId ? { connect: { id: input.contactId } } : { disconnect: true };
  if (input.companyId !== undefined) data.company = input.companyId ? { connect: { id: input.companyId } } : { disconnect: true };
  if (input.leadId !== undefined) data.lead = input.leadId ? { connect: { id: input.leadId } } : { disconnect: true };
  if (input.dealId !== undefined) data.deal = input.dealId ? { connect: { id: input.dealId } } : { disconnect: true };

  return prisma.activity.update({ where: { id }, data, include: activityInclude });
}

export async function deleteActivity(user: AuthUser, id: string) {
  const existing = await prisma.activity.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Activity');
  assertRecordAccess(user, existing.userId);
  await prisma.activity.delete({ where: { id } });
  return { id };
}
