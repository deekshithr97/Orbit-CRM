import type { Request, Response } from 'express';
import * as activityService from '../services/activity.service.js';
import * as noteService from '../services/note.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof activityService.listActivities>[1];
  const { rows, total } = await activityService.listActivities(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function create(req: Request, res: Response) {
  created(res, await activityService.createActivity(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await activityService.updateActivity(authUser(req), req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  ok(res, await activityService.deleteActivity(authUser(req), req.params.id));
}

export async function createNote(req: Request, res: Response) {
  created(res, await noteService.createNote(authUser(req), req.body));
}

export async function deleteNote(req: Request, res: Response) {
  ok(res, await noteService.deleteNote(authUser(req), req.params.id));
}
