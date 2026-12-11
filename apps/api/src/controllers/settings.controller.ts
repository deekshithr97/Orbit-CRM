import type { Request, Response } from 'express';
import { getSettings, updateSettings, updateProfile } from '../services/settings.service.js';
import { ok } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function get(_req: Request, res: Response) {
  ok(res, await getSettings());
}

export async function update(req: Request, res: Response) {
  ok(res, await updateSettings(authUser(req), req.body));
}

export async function profile(req: Request, res: Response) {
  ok(res, await updateProfile(authUser(req), req.body));
}
