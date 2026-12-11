import type { Request, Response } from 'express';
import * as leadService from '../services/lead.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof leadService.listLeads>[1];
  const { rows, total } = await leadService.listLeads(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  ok(res, await leadService.getLead(authUser(req), req.params.id));
}

export async function create(req: Request, res: Response) {
  created(res, await leadService.createLead(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await leadService.updateLead(authUser(req), req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  ok(res, await leadService.deleteLead(authUser(req), req.params.id));
}

export async function convert(req: Request, res: Response) {
  created(res, await leadService.convertLead(authUser(req), req.params.id, req.body));
}

export async function options(req: Request, res: Response) {
  ok(res, await leadService.leadOptions(authUser(req)));
}
