import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { hashPassword } from './auth.service.js';
import { orderBy, paginate } from '../utils/query.js';
import type { AuthUser } from '../lib/types.js';

export interface UserQuery {
  page: number;
  pageSize: number;
  search?: string;
  sort?: string;
  order: 'asc' | 'desc';
  role?: Prisma.UserWhereInput['role'];
  isActive?: 'true' | 'false';
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  role: 'ADMIN' | 'SALES_MANAGER' | 'SALES_REP';
  jobTitle?: string | null;
  phone?: string | null;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: 'ADMIN' | 'SALES_MANAGER' | 'SALES_REP';
  jobTitle?: string | null;
  phone?: string | null;
  isActive?: boolean;
}

const publicSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  jobTitle: true,
  phone: true,
  createdAt: true,
  _count: { select: { contacts: true, deals: true, tasks: true, activities: true } },
} as const;

export async function listUsers(query: UserQuery) {
  const { skip, take } = paginate(query);
  const filters: Prisma.UserWhereInput[] = [];
  if (query.role) filters.push({ role: query.role });
  if (query.isActive) filters.push({ isActive: query.isActive === 'true' });
  if (query.search) {
    filters.push({
      OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
        { jobTitle: { contains: query.search, mode: 'insensitive' } },
      ],
    });
  }
  const where: Prisma.UserWhereInput = filters.length ? { AND: filters } : {};

  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: publicSelect,
      orderBy: orderBy(query.sort, query.order, ['createdAt', 'name', 'email', 'role'], 'createdAt'),
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ]);

  return { rows, total };
}

export async function getUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: publicSelect });
  if (!user) throw ApiError.notFound('User');
  return user;
}

export async function createUser(input: CreateUserInput) {
  const passwordHash = await hashPassword(input.password);
  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email.toLowerCase(),
      passwordHash,
      role: input.role,
      jobTitle: input.jobTitle ?? null,
      phone: input.phone ?? null,
    },
    select: publicSelect,
  });
}

export async function updateUser(actor: AuthUser, id: string, input: UpdateUserInput) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) throw ApiError.notFound('User');

  if (id === actor.id && input.role && input.role !== 'ADMIN' && existing.role === 'ADMIN') {
    throw ApiError.badRequest('You cannot remove your own administrator role');
  }
  if (id === actor.id && input.isActive === false) {
    throw ApiError.badRequest('You cannot deactivate your own account');
  }

  const losesAdminRole = input.role !== undefined && input.role !== 'ADMIN';
  if (existing.role === 'ADMIN' && (losesAdminRole || input.isActive === false)) {
    const activeAdmins = await prisma.user.count({ where: { role: 'ADMIN', isActive: true, id: { not: id } } });
    if (activeAdmins === 0) throw ApiError.badRequest('At least one active administrator is required');
  }

  const data: Prisma.UserUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.email !== undefined) data.email = input.email.toLowerCase();
  if (input.role !== undefined) data.role = input.role;
  if (input.jobTitle !== undefined) data.jobTitle = input.jobTitle ?? null;
  if (input.phone !== undefined) data.phone = input.phone ?? null;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.password) data.passwordHash = await hashPassword(input.password);

  const updated = await prisma.user.update({ where: { id }, data, select: publicSelect });

  if (input.isActive === false || input.password) {
    await prisma.session.deleteMany({ where: { userId: id } });
  }

  return updated;
}

export async function deactivateUser(actor: AuthUser, id: string) {
  return updateUser(actor, id, { isActive: false });
}

export async function employeeOptions(actor?: AuthUser) {
  const manager = !actor || actor.role === 'ADMIN' || actor.role === 'SALES_MANAGER';
  return prisma.user.findMany({
    where: manager ? { isActive: true } : { isActive: true, id: actor.id },
    select: { id: true, name: true, role: true, ...(manager ? { email: true } : {}) },
    orderBy: { name: 'asc' },
  });
}

export async function getUserPerformance(id: string) {
  const user = await getUser(id);
  const [wonDeals, openDeals, lostDeals, tasksCompleted, tasksPending, activities] = await prisma.$transaction([
    prisma.deal.findMany({ where: { ownerId: id, stage: 'WON' }, select: { value: true, closedAt: true, createdAt: true } }),
    prisma.deal.count({ where: { ownerId: id, stage: { in: ['QUALIFICATION', 'PROPOSAL', 'NEGOTIATION'] } } }),
    prisma.deal.count({ where: { ownerId: id, stage: 'LOST' } }),
    prisma.task.count({ where: { assigneeId: id, status: 'COMPLETED' } }),
    prisma.task.count({ where: { assigneeId: id, status: { not: 'COMPLETED' } } }),
    prisma.activity.count({ where: { userId: id } }),
  ]);

  return {
    user,
    metrics: {
      wonRevenue: wonDeals.reduce((s, d) => s + Number(d.value), 0),
      wonDeals: wonDeals.length,
      openDeals,
      lostDeals,
      tasksCompleted,
      tasksPending,
      activities,
    },
  };
}
