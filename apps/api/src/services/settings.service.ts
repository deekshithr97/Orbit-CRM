import { prisma } from '../lib/prisma.js';
import { assertCanManageSettings } from '../utils/access.js';
import type { AuthUser } from '../lib/types.js';

export interface UpdateSettingsInput {
  companyName?: string;
  companyEmail?: string | null;
  companyPhone?: string | null;
  companyAddress?: string | null;
  website?: string | null;
  currency?: string;
  locale?: string;
  timezone?: string;
  dateFormat?: string;
}

export async function getSettings() {
  let settings = await prisma.appSetting.findUnique({ where: { id: 'singleton' } });
  if (!settings) {
    settings = await prisma.appSetting.create({ data: { id: 'singleton' } });
  }
  return settings;
}

export async function updateSettings(user: AuthUser, input: UpdateSettingsInput) {
  assertCanManageSettings(user);
  await getSettings();
  return prisma.appSetting.update({ where: { id: 'singleton' }, data: input });
}

export async function updateProfile(
  user: AuthUser,
  input: { name?: string; jobTitle?: string | null; phone?: string | null; theme?: string },
) {
  return prisma.user.update({
    where: { id: user.id },
    data: input,
    select: { id: true, name: true, email: true, role: true, jobTitle: true, phone: true, theme: true },
  });
}
