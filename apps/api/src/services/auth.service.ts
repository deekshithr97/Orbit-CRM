import argon2 from 'argon2';
import type { Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { randomToken, hashToken } from '../utils/tokens.js';
import { ApiError } from '../utils/api-error.js';

const ARGON_OPTIONS = { type: 2 as const, memoryCost: 19456, timeCost: 2, parallelism: 1 };

export function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON_OPTIONS);
}

export function verifyPassword(hash: string, password: string): Promise<boolean> {
  return argon2.verify(hash, password);
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: env.sessionTtlMs,
  };
}

export async function login(
  email: string,
  password: string,
  meta: { ip?: string; userAgent?: string },
) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  // Always verify against a hash to avoid leaking which emails exist.
  const dummyHash = '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHR2YWx1ZQ$3g2vJmB8u1p5C0fK7yQm8l1Yt0Xc2Qq4Wm9s3nJ6v0k';
  const valid = await verifyPassword(user?.passwordHash ?? dummyHash, password).catch(() => false);

  if (!user || !valid) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + env.sessionTtlMs);

  const session = await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt,
      ip: meta.ip,
      userAgent: meta.userAgent?.slice(0, 300),
    },
  });

  // Housekeeping: remove expired sessions for this user.
  await prisma.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });

  return { token, sessionId: session.id, user };
}

export function setSessionCookie(res: Response, token: string) {
  res.cookie(env.cookieName, token, sessionCookieOptions());
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(env.cookieName, { ...sessionCookieOptions(), maxAge: undefined });
}

export function rotateCsrfCookie(res: Response) {
  res.cookie(env.csrfCookieName, randomToken(24), {
    httpOnly: false,
    sameSite: 'lax',
    secure: env.COOKIE_SECURE,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export async function logout(sessionId?: string) {
  if (sessionId) await prisma.session.delete({ where: { id: sessionId } }).catch(() => undefined);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string, sessionId?: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw ApiError.notFound('User');

  const valid = await verifyPassword(user.passwordHash, currentPassword);
  if (!valid) throw ApiError.badRequest('Current password is incorrect');

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });

  // Invalidate every other session.
  await prisma.session.deleteMany({
    where: { userId, ...(sessionId ? { id: { not: sessionId } } : {}) },
  });
}

export async function getPublicUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      jobTitle: true,
      phone: true,
      theme: true,
      createdAt: true,
    },
  });
  if (!user) throw ApiError.notFound('User');
  return user;
}
