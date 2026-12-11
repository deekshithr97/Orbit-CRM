import type { Request, Response } from 'express';
import * as taskService from '../services/task.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof taskService.listTasks>[1];
  const { rows, total } = await taskService.listTasks(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  ok(res, await taskService.getTask(authUser(req), req.params.id));
}

export async function create(req: Request, res: Response) {
  created(res, await taskService.createTask(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await taskService.updateTask(authUser(req), req.params.id, req.body));
}

export async function setStatus(req: Request, res: Response) {
  ok(res, await taskService.setTaskStatus(authUser(req), req.params.id, req.body.status));
}

export async function remove(req: Request, res: Response) {
  ok(res, await taskService.deleteTask(authUser(req), req.params.id));
}

export async function stats(req: Request, res: Response) {
  ok(res, await taskService.taskStats(authUser(req)));
}
