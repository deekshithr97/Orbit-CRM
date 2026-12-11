import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { assertCanAccessLinkedRecords, assertRecordAccess } from '../utils/access.js';
import { noteInclude } from './selects.js';
import type { AuthUser } from '../lib/types.js';

export async function createNote(
  user: AuthUser,
  input: { body: string; contactId?: string | null; companyId?: string | null; leadId?: string | null; dealId?: string | null },
) {
  const targets = [input.contactId, input.companyId, input.leadId, input.dealId].filter(Boolean);
  if (!targets.length) throw ApiError.badRequest('Attach the note to a record');
  await assertCanAccessLinkedRecords(prisma, user, input);

  return prisma.note.create({
    data: {
      body: input.body,
      authorId: user.id,
      contactId: input.contactId ?? null,
      companyId: input.companyId ?? null,
      leadId: input.leadId ?? null,
      dealId: input.dealId ?? null,
    },
    include: noteInclude,
  });
}

export async function deleteNote(user: AuthUser, id: string) {
  const note = await prisma.note.findUnique({ where: { id } });
  if (!note) throw ApiError.notFound('Note');
  assertRecordAccess(user, note.authorId);
  await prisma.note.delete({ where: { id } });
  return { id };
}
