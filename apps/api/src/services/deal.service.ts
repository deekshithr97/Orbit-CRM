import { Prisma, type DealStage } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertCanAccessLinkedRecords, assertRecordAccess, isManager, ownerScope } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import { DEAL_STAGES, OPEN_STAGES } from '../lib/constants.js';
import { toDate } from '../utils/dates.js';
import type { CreateDealInput, UpdateDealInput } from '../validators/deal.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude, noteInclude } from './selects.js';

const listInclude = {
  owner: { select: { id: true, name: true } },
  company: { select: { id: true, name: true } },
  contact: { select: { id: true, firstName: true, lastName: true } },
} as const;

export interface DealQuery {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  order: 'asc' | 'desc';
  stage?: Prisma.DealWhereInput['stage'];
  ownerId?: string;
  companyId?: string;
  contactId?: string;
}

export async function listDeals(user: AuthUser, query: DealQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.DealWhereInput[] = [ownerScope(user) as Prisma.DealWhereInput];

  if (query.stage) filters.push({ stage: query.stage });
  if (query.ownerId) filters.push({ ownerId: query.ownerId });
  if (query.companyId) filters.push({ companyId: query.companyId });
  if (query.contactId) filters.push({ contactId: query.contactId });
  if (query.search) {
    filters.push({
      OR: [
        { title: { contains: query.search, mode: 'insensitive' } },
        { company: { name: { contains: query.search, mode: 'insensitive' } } },
      ],
    });
  }

  const where: Prisma.DealWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.deal.findMany({
      where,
      include: listInclude,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'title', 'value', 'stage', 'expectedCloseDate', 'updatedAt'], 'createdAt'),
      skip,
      take,
    }),
    prisma.deal.count({ where }),
  ]);

  return { rows, total };
}

export async function getDeal(user: AuthUser, id: string) {
  const deal = await prisma.deal.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      company: true,
      contact: true,
      tasks: { include: { assignee: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } },
      activities: { include: activityInclude, orderBy: { occurredAt: 'desc' }, take: 25 },
      notes: { include: noteInclude, orderBy: { createdAt: 'desc' } },
      lead: { select: { id: true, firstName: true, lastName: true } },
    },
  });
  if (!deal) throw ApiError.notFound('Deal');
  assertRecordAccess(user, deal.ownerId);
  return deal;
}

export async function createDeal(user: AuthUser, input: CreateDealInput) {
  await assertCanAccessLinkedRecords(prisma, user, input);

  return prisma.deal.create({
    data: {
      title: input.title,
      value: input.value,
      stage: input.stage,
      expectedCloseDate: toDate(input.expectedCloseDate) ?? null,
      lostReason: input.stage === 'LOST' ? (input.lostReason ?? null) : null,
      closedAt: input.stage === 'WON' || input.stage === 'LOST' ? new Date() : null,
      contactId: input.contactId ?? null,
      companyId: input.companyId ?? null,
      ownerId: isManager(user) ? (input.ownerId ?? user.id) : user.id,
    },
    include: listInclude,
  });
}

export async function updateDeal(user: AuthUser, id: string, input: UpdateDealInput) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Deal');
  assertRecordAccess(user, existing.ownerId);

  await assertCanAccessLinkedRecords(prisma, user, input);

  const data: Prisma.DealUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.value !== undefined) data.value = input.value;
  if (input.expectedCloseDate !== undefined) data.expectedCloseDate = toDate(input.expectedCloseDate) ?? null;
  if (input.lostReason !== undefined) data.lostReason = input.lostReason ?? null;
  if (input.contactId !== undefined) data.contact = input.contactId ? { connect: { id: input.contactId } } : { disconnect: true };
  if (input.companyId !== undefined) data.company = input.companyId ? { connect: { id: input.companyId } } : { disconnect: true };
  if (input.ownerId !== undefined && isManager(user)) {
    data.owner = input.ownerId ? { connect: { id: input.ownerId } } : { disconnect: true };
  }
  if (input.stage !== undefined && input.stage !== existing.stage) {
    data.stage = input.stage;
    data.closedAt = input.stage === 'WON' || input.stage === 'LOST' ? new Date() : null;
    if (input.stage !== 'LOST') data.lostReason = null;
    if (input.stage === 'LOST' && input.lostReason === undefined) data.lostReason = existing.lostReason ?? null;
  }

  return prisma.deal.update({ where: { id }, data, include: listInclude });
}

export async function changeStage(user: AuthUser, id: string, stage: DealStage, lostReason?: string | null) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Deal');
  assertRecordAccess(user, existing.ownerId);

  if (existing.stage === stage) return existing;

  return prisma.deal.update({
    where: { id },
    data: {
      stage,
      closedAt: stage === 'WON' || stage === 'LOST' ? new Date() : null,
      lostReason: stage === 'LOST' ? (lostReason ?? existing.lostReason ?? null) : null,
    },
    include: listInclude,
  });
}

export async function deleteDeal(user: AuthUser, id: string) {
  const existing = await prisma.deal.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Deal');
  assertRecordAccess(user, existing.ownerId);
  await prisma.deal.delete({ where: { id } });
  return { id };
}

export async function getPipeline(user: AuthUser) {
  const where = { AND: [ownerScope(user) as Prisma.DealWhereInput] };
  const deals = await prisma.deal.findMany({
    where,
    include: listInclude,
    orderBy: { updatedAt: 'desc' },
  });

  const grouped = DEAL_STAGES.map((stage) => {
    const items = deals.filter((d) => d.stage === stage);
    return {
      stage,
      count: items.length,
      value: items.reduce((sum, d) => sum + Number(d.value), 0),
      deals: items,
    };
  });

  const open = deals.filter((d) => (OPEN_STAGES as readonly string[]).includes(d.stage));
  const won = deals.filter((d) => d.stage === 'WON');
  const lost = deals.filter((d) => d.stage === 'LOST');
  const closed = won.length + lost.length;

  return {
    stages: grouped,
    summary: {
      openPipelineValue: open.reduce((s, d) => s + Number(d.value), 0),
      openDeals: open.length,
      wonRevenue: won.reduce((s, d) => s + Number(d.value), 0),
      wonDeals: won.length,
      lostDeals: lost.length,
      winRate: closed ? Math.round((won.length / closed) * 1000) / 10 : 0,
      averageDealValue: deals.length ? Math.round(deals.reduce((s, d) => s + Number(d.value), 0) / deals.length) : 0,
      totalDeals: deals.length,
    },
  };
}

export async function dealOptions(user: AuthUser) {
  return prisma.deal.findMany({
    where: ownerScope(user) as Prisma.DealWhereInput,
    select: { id: true, title: true, value: true, stage: true },
    orderBy: { updatedAt: 'desc' },
    take: 300,
  });
}
