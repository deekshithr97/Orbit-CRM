import type { Request } from 'express';
import type { AuthUser } from '../lib/types.js';
import { ApiError } from './api-error.js';

/** Returns the authenticated user, or throws for an unprotected route. */
export function authUser(req: Request): AuthUser {
  if (!req.user) throw ApiError.unauthorized();
  return req.user;
}

/** Reads a single string query parameter, ignoring repeated or nested values. */
export function queryString(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === 'string' ? value : undefined;
}
