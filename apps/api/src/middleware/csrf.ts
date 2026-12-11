import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { randomToken, safeEqual } from '../utils/tokens.js';
import { ApiError } from '../utils/api-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Double submit cookie CSRF protection.
 * A non HTTP-only cookie holds a random token, the client sends it back in
 * the x-csrf-token header for every state changing request.
 */
export function csrf(req: Request, res: Response, next: NextFunction) {
  let token = req.cookies?.[env.csrfCookieName] as string | undefined;

  if (!token) {
    token = randomToken(24);
    res.cookie(env.csrfCookieName, token, {
      httpOnly: false,
      sameSite: 'lax',
      secure: env.COOKIE_SECURE,
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  if (SAFE_METHODS.has(req.method)) return next();

  const header = (req.get('x-csrf-token') ?? '') as string;
  if (!header || !safeEqual(header, token)) {
    return next(new ApiError(403, 'CSRF_FAILED', 'Invalid CSRF token'));
  }

  next();
}
