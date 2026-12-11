import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { hashToken } from '../utils/tokens.js';
import type { AuthUser } from '../lib/types.js';
import { ApiError } from '../utils/api-error.js';

function toAuthUser(user: {
  id: string;
  name: string;
  email: string;
  role: AuthUser['role'];
  isActive: boolean;
  jobTitle: string | null;
  phone: string | null;
  theme: string;
}): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    jobTitle: user.jobTitle,
    phone: user.phone,
    theme: user.theme,
  };
}

/** Attaches the session user to the request when a valid session cookie is present. */
export async function attachUser(req: Request, _res: Response, next: NextFunction) {
  try {
    const raw = req.cookies?.[env.cookieName] as string | undefined;
    if (!raw) return next();

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(raw) },
      include: { user: true },
    });

    if (!session || session.expiresAt.getTime() < Date.now() || !session.user.isActive) {
      if (session) await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined);
      return next();
    }

    req.user = toAuthUser(session.user);
    req.sessionId = session.id;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(ApiError.unauthorized());
  next();
}
