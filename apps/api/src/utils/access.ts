import type { Prisma } from '@prisma/client';
import type { AuthUser } from '../lib/types.js';
import { ApiError } from './api-error.js';

export function isAdmin(user: AuthUser): boolean {
  return user.role === 'ADMIN';
}

export function isManager(user: AuthUser): boolean {
  return user.role === 'ADMIN' || user.role === 'SALES_MANAGER';
}

/**
 * Row level scope. Administrators and sales managers see the whole workspace.
 * Sales representatives only see records they own or are assigned to.
 */
export function ownerScope(user: AuthUser): Prisma.ContactWhereInput & Prisma.CompanyWhereInput & Prisma.LeadWhereInput & Prisma.DealWhereInput {
  if (isManager(user)) return {};
  return { ownerId: user.id };
}

export function taskScope(user: AuthUser): Prisma.TaskWhereInput {
  if (isManager(user)) return {};
  return { assigneeId: user.id };
}

export function activityScope(user: AuthUser): Prisma.ActivityWhereInput {
  if (isManager(user)) return {};
  return { userId: user.id };
}

export function assertCanManageUsers(user: AuthUser): void {
  if (!isAdmin(user)) throw ApiError.forbidden('Only administrators can manage users');
}

export function assertCanManageSettings(user: AuthUser): void {
  if (!isAdmin(user)) throw ApiError.forbidden('Only administrators can change workspace settings');
}

/** Ensures a representative can only touch records that are assigned to them. */
export function assertRecordAccess(user: AuthUser, ownerId: string | null | undefined): void {
  if (isManager(user)) return;
  if (!ownerId || ownerId !== user.id) {
    throw ApiError.forbidden('This record is not assigned to you');
  }
}

interface LinkedRecordLookup {
  contact: { findUnique(args: { where: { id: string } }): Promise<{ ownerId: string | null } | null> };
  company: { findUnique(args: { where: { id: string } }): Promise<{ ownerId: string | null } | null> };
  lead: { findUnique(args: { where: { id: string } }): Promise<{ ownerId: string | null } | null> };
  deal: { findUnique(args: { where: { id: string } }): Promise<{ ownerId: string | null } | null> };
}

/**
 * Checks every linked record the caller supplied. A representative may only
 * attach notes, activities, deals and tasks to records assigned to them.
 */
export async function assertCanAccessLinkedRecords(
  db: LinkedRecordLookup,
  user: AuthUser,
  links: { contactId?: string | null; companyId?: string | null; leadId?: string | null; dealId?: string | null },
): Promise<void> {
  if (links.contactId) {
    const contact = await db.contact.findUnique({ where: { id: links.contactId } });
    if (!contact) throw ApiError.badRequest('Selected contact does not exist');
    assertRecordAccess(user, contact.ownerId);
  }
  if (links.companyId) {
    const company = await db.company.findUnique({ where: { id: links.companyId } });
    if (!company) throw ApiError.badRequest('Selected company does not exist');
    assertRecordAccess(user, company.ownerId);
  }
  if (links.leadId) {
    const lead = await db.lead.findUnique({ where: { id: links.leadId } });
    if (!lead) throw ApiError.badRequest('Selected lead does not exist');
    assertRecordAccess(user, lead.ownerId);
  }
  if (links.dealId) {
    const deal = await db.deal.findUnique({ where: { id: links.dealId } });
    if (!deal) throw ApiError.badRequest('Selected deal does not exist');
    assertRecordAccess(user, deal.ownerId);
  }
}
