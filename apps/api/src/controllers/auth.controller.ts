import type { Request, Response } from 'express';
import { z } from 'zod';
import * as authService from '../services/auth.service.js';
import { getSettings, updateProfile as persistProfile } from '../services/settings.service.js';
import { ok, created } from '../utils/response.js';
import { passwordPolicy } from '../validators/user.js';
import { authUser } from '../utils/request.js';

export const loginSchema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const passwordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordPolicy,
});

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const { token, user } = await authService.login(email, password, {
    ip: req.ip,
    userAgent: req.get('user-agent') ?? undefined,
  });

  authService.setSessionCookie(res, token);
  // Rotate the CSRF token on login so a pre-login token cannot be reused.
  authService.rotateCsrfCookie(res);
  const settings = await getSettings();

  ok(res, {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      jobTitle: user.jobTitle,
      phone: user.phone,
      theme: user.theme,
      isActive: user.isActive,
    },
    settings,
  });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(req.sessionId);
  authService.clearSessionCookie(res);
  ok(res, { message: 'Signed out' });
}

export async function me(req: Request, res: Response) {
  const [user, settings] = await Promise.all([authService.getPublicUser(authUser(req).id), getSettings()]);
  ok(res, { user, settings });
}

export async function updateProfile(req: Request, res: Response) {
  ok(res, await persistProfile(authUser(req), req.body));
}

export async function changePassword(req: Request, res: Response) {
  await authService.changePassword(authUser(req).id, req.body.currentPassword, req.body.newPassword, req.sessionId);
  ok(res, { message: 'Password updated' });
}

export async function csrfToken(_req: Request, res: Response) {
  created(res, { message: 'CSRF cookie issued' });
}
