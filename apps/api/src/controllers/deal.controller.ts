import type { Request, Response } from 'express';
import * as dealService from '../services/deal.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof dealService.listDeals>[1];
  const { rows, total } = await dealService.listDeals(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  ok(res, await dealService.getDeal(authUser(req), req.params.id));
}

export async function create(req: Request, res: Response) {
  created(res, await dealService.createDeal(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await dealService.updateDeal(authUser(req), req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  ok(res, await dealService.deleteDeal(authUser(req), req.params.id));
}

export async function changeStage(req: Request, res: Response) {
  ok(res, await dealService.changeStage(authUser(req), req.params.id, req.body.stage, req.body.lostReason));
}

export async function pipeline(req: Request, res: Response) {
  ok(res, await dealService.getPipeline(authUser(req)));
}

export async function options(req: Request, res: Response) {
  ok(res, await dealService.dealOptions(authUser(req)));
}
