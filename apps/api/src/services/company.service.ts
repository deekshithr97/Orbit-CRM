import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertRecordAccess, isManager, ownerScope } from '../utils/access.js';
import { orderBy, paginate } from '../utils/query.js';
import type { CompanyQuery, CreateCompanyInput, UpdateCompanyInput } from '../validators/company.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude, noteInclude } from './selects.js';

const listInclude = {
  owner: { select: { id: true, name: true } },
  _count: { select: { contacts: true, deals: true } },
} as const;

export async function listCompanies(user: AuthUser, query: CompanyQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.CompanyWhereInput[] = [ownerScope(user) as Prisma.CompanyWhereInput];

  if (query.industry) filters.push({ industry: query.industry });
  if (query.ownerId) filters.push({ ownerId: query.ownerId });
  if (query.search) {
    filters.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { industry: { contains: query.search, mode: 'insensitive' } },
        { website: { contains: query.search, mode: 'insensitive' } },
        { address: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }

  const where: Prisma.CompanyWhereInput = { AND: filters };
  const [rows, total] = await prisma.$transaction([
    prisma.company.findMany({
      where,
      include: listInclude,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'name', 'industry', 'annualRevenue', 'updatedAt'], 'createdAt'),
      skip,
      take,
    }),
    prisma.company.count({ where }),
  ]);

  return { rows, total };
}

export async function getCompany(user: AuthUser, id: string) {
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      contacts: {
        include: { owner: { select: { id: true, name: true } } },
        orderBy: { firstName: 'asc' },
      },
      deals: {
        include: { owner: { select: { id: true, name: true } }, contact: { select: { id: true, firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
      },
      activities: { include: activityInclude, orderBy: { occurredAt: 'desc' }, take: 25 },
      notes: { include: noteInclude, orderBy: { createdAt: 'desc' } },
    },
  });
  if (!company) throw ApiError.notFound('Company');
  assertRecordAccess(user, company.ownerId);
  return company;
}

export async function createCompany(user: AuthUser, input: CreateCompanyInput) {
  return prisma.company.create({
    data: {
      name: input.name,
      industry: input.industry ?? null,
      website: input.website ?? null,
      phone: input.phone ?? null,
      address: input.address ?? null,
      employeeCount: input.employeeCount ?? null,
      annualRevenue: input.annualRevenue ?? null,
      description: input.description ?? null,
      ownerId: isManager(user) ? (input.ownerId ?? user.id) : user.id,
    },
    include: listInclude,
  });
}

export async function updateCompany(user: AuthUser, id: string, input: UpdateCompanyInput) {
  const existing = await prisma.company.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Company');
  assertRecordAccess(user, existing.ownerId);

  const data: Prisma.CompanyUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.industry !== undefined) data.industry = input.industry ?? null;
  if (input.website !== undefined) data.website = input.website ?? null;
  if (input.phone !== undefined) data.phone = input.phone ?? null;
  if (input.address !== undefined) data.address = input.address ?? null;
  if (input.employeeCount !== undefined) data.employeeCount = input.employeeCount ?? null;
  if (input.annualRevenue !== undefined) data.annualRevenue = input.annualRevenue ?? null;
  if (input.description !== undefined) data.description = input.description ?? null;
  if (input.ownerId !== undefined && isManager(user)) {
    data.owner = input.ownerId ? { connect: { id: input.ownerId } } : { disconnect: true };
  }

  return prisma.company.update({ where: { id }, data, include: listInclude });
}

export async function deleteCompany(user: AuthUser, id: string) {
  const existing = await prisma.company.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('Company');
  assertRecordAccess(user, existing.ownerId);
  await prisma.company.delete({ where: { id } });
  return { id };
}

export async function companyOptions(user: AuthUser) {
  return prisma.company.findMany({
    where: ownerScope(user) as Prisma.CompanyWhereInput,
    select: { id: true, name: true, industry: true },
    orderBy: { name: 'asc' },
    take: 500,
  });
}

export async function listIndustries() {
  const rows = await prisma.company.findMany({
    where: { industry: { not: null } },
    select: { industry: true },
    distinct: ['industry'],
    orderBy: { industry: 'asc' },
  });
  return rows.map((r) => r.industry).filter(Boolean) as string[];
}
