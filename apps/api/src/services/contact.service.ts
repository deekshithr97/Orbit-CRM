import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertRecordAccess, isManager, ownerScope } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import type { ContactQuery, CreateContactInput, UpdateContactInput } from '../validators/contact.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude, noteInclude } from './selects.js';

const listInclude = {
  company: { select: { id: true, name: true } },
  owner: { select: { id: true, name: true } },
  _count: { select: { deals: true, activities: true } },
} as const;

export async function listContacts(user: AuthUser, query: ContactQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.ContactWhereInput[] = [ownerScope(user) as Prisma.ContactWhereInput];

  if (query.status) filters.push({ status: query.status });
  if (query.companyId) filters.push({ companyId: query.companyId });
  if (query.ownerId) filters.push({ ownerId: query.ownerId });
  if (query.search) {
    filters.push({
      OR: [
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
        { jobTitle: { contains: query.search, mode: 'insensitive' } },
        { company: { name: { contains: query.search, mode: 'insensitive' } } },
      ],
    });
  }

  const where: Prisma.ContactWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.contact.findMany({
      where,
      include: listInclude,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'firstName', 'lastName', 'email', 'status', 'updatedAt'], 'createdAt'),
      skip,
      take,
    }),
    prisma.contact.count({ where }),
  ]);

  return { rows, total };
}

export async function getContact(user: AuthUser, id: string) {
  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      company: true,
      owner: { select: { id: true, name: true, email: true } },
      deals: {
        include: { company: { select: { id: true, name: true } }, owner: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      },
      tasks: {
        include: { assignee: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 20,
      },
      activities: { include: activityInclude, orderBy: { occurredAt: 'desc' }, take: 25 },
      notes: { include: noteInclude, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!contact) throw ApiError.notFound('Contact');
  assertRecordAccess(user, contact.ownerId);
  return contact;
}

export async function createContact(user: AuthUser, input: CreateContactInput) {
  if (input.companyId) {
    const company = await prisma.company.findUnique({ where: { id: input.companyId } });
    if (!company) throw ApiError.badRequest('Selected company does not exist');
  }

  const ownerId = isManager(user) ? (input.ownerId ?? user.id) : user.id;

  return prisma.contact.create({
    data: {
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      phone: input.phone ?? null,
      jobTitle: input.jobTitle ?? null,
      location: input.location ?? null,
      status: input.status,
      companyId: input.companyId ?? null,
      ownerId,
    },
    include: listInclude,
  });
}

export async function updateContact(user: AuthUser, id: string, input: UpdateContactInput) {
  const existing = await prisma.contact.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Contact');
  assertRecordAccess(user, existing.ownerId);

  if (input.companyId) {
    const company = await prisma.company.findUnique({ where: { id: input.companyId } });
    if (!company) throw ApiError.badRequest('Selected company does not exist');
  }

  const data: Prisma.ContactUpdateInput = {};
  if (input.firstName !== undefined) data.firstName = input.firstName;
  if (input.lastName !== undefined) data.lastName = input.lastName;
  if (input.email !== undefined) data.email = input.email.toLowerCase();
  if (input.phone !== undefined) data.phone = input.phone ?? null;
  if (input.jobTitle !== undefined) data.jobTitle = input.jobTitle ?? null;
  if (input.location !== undefined) data.location = input.location ?? null;
  if (input.status !== undefined) data.status = input.status;
  if (input.companyId !== undefined) data.company = input.companyId ? { connect: { id: input.companyId } } : { disconnect: true };
  if (input.ownerId !== undefined && isManager(user)) {
    data.owner = input.ownerId ? { connect: { id: input.ownerId } } : { disconnect: true };
  }

  return prisma.contact.update({ where: { id }, data, include: listInclude });
}

export async function deleteContact(user: AuthUser, id: string) {
  const existing = await prisma.contact.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Contact');
  assertRecordAccess(user, existing.ownerId);
  await prisma.contact.delete({ where: { id } });
  return { id };
}

export async function contactOptions(user: AuthUser) {
  return prisma.contact.findMany({
    where: ownerScope(user) as Prisma.ContactWhereInput,
    select: { id: true, firstName: true, lastName: true, email: true, company: { select: { id: true, name: true } } },
    orderBy: [{ firstName: 'asc' }],
    take: 500,
  });
}

