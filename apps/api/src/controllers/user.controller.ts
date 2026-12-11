import type { Request, Response } from 'express';
import * as userService from '../services/user.service.js';
import { assertCanManageUsers, isManager } from '../utils/access.js';
import { created, ok, paginated } from '../utils/response.js';
import { ApiError } from '../utils/api-error.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  if (!isManager(authUser(req))) throw ApiError.forbidden('Only managers can view the team directory');
  const query = req.query as unknown as Parameters<typeof userService.listUsers>[0];
  const { rows, total } = await userService.listUsers(query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  if (!isManager(authUser(req))) throw ApiError.forbidden();
  ok(res, await userService.getUser(req.params.id));
}

export async function create(req: Request, res: Response) {
  assertCanManageUsers(authUser(req));
  created(res, await userService.createUser(req.body));
}

export async function update(req: Request, res: Response) {
  assertCanManageUsers(authUser(req));
  ok(res, await userService.updateUser(authUser(req), req.params.id, req.body));
}

export async function deactivate(req: Request, res: Response) {
  assertCanManageUsers(authUser(req));
  ok(res, await userService.deactivateUser(authUser(req), req.params.id));
}

export async function options(req: Request, res: Response) {
  ok(res, await userService.employeeOptions(authUser(req)));
}

export async function performance(req: Request, res: Response) {
  if (!isManager(authUser(req))) throw ApiError.forbidden();
  ok(res, await userService.getUserPerformance(req.params.id));
}
