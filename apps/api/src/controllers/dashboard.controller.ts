import type { Request, Response } from 'express';
import { getDashboard } from '../services/dashboard.service.js';
import { ok } from '../utils/response.js';
import { authUser, queryString } from '../utils/request.js';

export async function dashboard(req: Request, res: Response) {
  ok(res, await getDashboard(authUser(req), { from: queryString(req, 'from'), to: queryString(req, 'to') }));
}
