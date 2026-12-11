import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertCanAccessLinkedRecords, assertRecordAccess, isManager, ownerScope } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import { toDate } from '../utils/dates.js';
import type { ConvertLeadInput, CreateLeadInput, LeadQuery, UpdateLeadInput } from '../validators/lead.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude, noteInclude } from './selects.js';

const listInclude = {
  owner: { select: { id: true, name: true } },
  convertedContact: { select: { id: true, firstName: true, lastName: true } },
  convertedDeal: { select: { id: true, title: true, stage: true, value: true } },
} as const;

export async function listLeads(user: AuthUser, query: LeadQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.LeadWhereInput[] = [ownerScope(user) as Prisma.LeadWhereInput];

  if (query.status) filters.push({ status: query.status });
  if (query.source) filters.push({ source: query.source });
  if (query.ownerId) filters.push({ ownerId: query.ownerId });
  if (query.search) {
    filters.push({
      OR: [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { companyName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.LeadWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.lead.findMany({
      where,
      include: listInclude,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'firstName', 'lastName', 'status', 'value', 'updatedAt'], 'createdAt'),
      skip,
      take,
    }),
    prisma.lead.count({ where }),
  ]);

  return { rows, total };
}

export async function getLead(user: AuthUser, id: string) {
  const lead = await prisma.lead.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      convertedContact: true,
      convertedDeal: true,
      tasks: { include: { assignee: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } },
      activities: { include: activityInclude, orderBy: { occurredAt: 'desc' }, take: 25 },
      notes: { include: noteInclude, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!lead) throw ApiError.notFound('Lead');
  assertRecordAccess(user, lead.ownerId);
  return lead;
}

export async function createLead(user: AuthUser, input: CreateLeadInput) {
  return prisma.lead.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      phone: input.phone ?? null,
      companyName: input.companyName ?? null,
      jobTitle: input.jobTitle ?? null,
      source: input.source,
      status: input.status,
      value: input.value,
      description: input.notes ?? null,
      ownerId: isManager(user) ? (input.ownerId ?? user.id) : user.id,
    },
    include: listInclude,
  });
}

export async function updateLead(user: AuthUser, id: string, input: UpdateLeadInput) {
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Lead');
  assertRecordAccess(user, existing.ownerId);

  const data: Prisma.LeadUpdateInput = {};
  if (input.firstName !== undefined) data.firstName = input.firstName;
  if (input.lastName !== undefined) data.lastName = input.lastName;
  if (input.email !== undefined) data.email = input.email.toLowerCase();
  if (input.phone !== undefined) data.phone = input.phone ?? null;
  if (input.companyName !== undefined) data.companyName = input.companyName ?? null;
  if (input.jobTitle !== undefined) data.jobTitle = input.jobTitle ?? null;
  if (input.source !== undefined) data.source = input.source;
  if (input.status !== undefined) data.status = input.status;
  if (input.value !== undefined) data.value = input.value;
  if (input.notes !== undefined) data.description = input.notes ?? null;
  if (input.ownerId !== undefined && isManager(user)) {
    data.owner = input.ownerId ? { connect: { id: input.ownerId } } : { disconnect: true };
  }

  return prisma.lead.update({ where: { id }, data, include: listInclude });
}

export async function deleteLead(user: AuthUser, id: string) {
  const existing = await prisma.lead.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Lead');
  assertRecordAccess(user, existing.ownerId);
  await prisma.lead.delete({ where: { id } });
  return { id };
}

/**
 * Converts a lead into a contact and, optionally, a deal.
 * The whole operation runs in a single transaction so partial records can never exist.
 */
export async function convertLead(user: AuthUser, id: string, input: ConvertLeadInput) {
  return prisma.$transaction(async (tx) => {
    const lead = await tx.lead.findUnique({ where: { id } });
    if (!lead) throw ApiError.notFound('Lead');
    assertRecordAccess(user, lead.ownerId);
    if (lead.convertedContactId || lead.convertedAt) {
      throw ApiError.conflict('This lead has already been converted');
    }
    if (lead.status === 'UNQUALIFIED') {
      throw ApiError.badRequest('Unqualified leads cannot be converted');
    }
    await assertCanAccessLinkedRecords(tx as unknown as Parameters<typeof assertCanAccessLinkedRecords>[0], user, input);

    const email = lead.email.toLowerCase();
    let contact = await tx.contact.findUnique({ where: { email } });

    if (contact) {
      assertRecordAccess(user, contact.ownerId);
      contact = await tx.contact.update({
        where: { id: contact.id },
        data: {
          companyId: contact.companyId ?? input.companyId ?? undefined,
          status: input.contactStatus,
          phone: contact.phone ?? lead.phone ?? undefined,
          jobTitle: contact.jobTitle ?? lead.jobTitle ?? undefined,
          ownerId: contact.ownerId ?? lead.ownerId ?? undefined,
        },
      });
    } else {
      contact = await tx.contact.create({
        data: {
          firstName: lead.firstName,
          lastName: lead.lastName,
          email,
          phone: lead.phone,
          jobTitle: lead.jobTitle,
          status: input.contactStatus,
          companyId: input.companyId ?? null,
          ownerId: lead.ownerId ?? user.id,
        },
      });
    }

    let deal = null;
    if (input.createDeal) {
      deal = await tx.deal.create({
        data: {
          title: input.dealTitle?.trim() || `${lead.companyName || `${lead.firstName} ${lead.lastName}`} — Opportunity`,
          value: input.dealValue ?? lead.value,
          stage: input.dealStage,
          expectedCloseDate: toDate(input.expectedCloseDate) ?? null,
          contactId: contact.id,
          companyId: input.companyId ?? null,
          ownerId: lead.ownerId ?? user.id,
        },
      });
    }

    const updatedLead = await tx.lead.update({
      where: { id },
      data: {
        status: 'QUALIFIED',
        convertedAt: new Date(),
        convertedContactId: contact.id,
        convertedDealId: deal?.id ?? null,
      },
      include: listInclude,
    });

    await tx.activity.create({
      data: {
        type: 'NOTE',
        subject: 'Lead converted',
        description: `Lead converted to contact ${contact.firstName} ${contact.lastName}${deal ? ` and deal "${deal.title}"` : ''}.`,
        userId: user.id,
        leadId: lead.id,
        contactId: contact.id,
        dealId: deal?.id ?? null,
      },
    });

    return { lead: updatedLead, contact, deal };
  });
}

export async function leadOptions(user: AuthUser) {
  return prisma.lead.findMany({
    where: { AND: [ownerScope(user) as Prisma.LeadWhereInput, { status: { in: ['NEW', 'CONTACTED', 'QUALIFIED'] } }] },
    select: { id: true, firstName: true, lastName: true, companyName: true, status: true },
    orderBy: { createdAt: 'desc' },
    take: 300,
  });
}
