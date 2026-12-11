import type { Request, Response } from 'express';
import * as companyService from '../services/company.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof companyService.listCompanies>[1];
  const { rows, total } = await companyService.listCompanies(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  ok(res, await companyService.getCompany(authUser(req), req.params.id));
}

export async function create(req: Request, res: Response) {
  created(res, await companyService.createCompany(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await companyService.updateCompany(authUser(req), req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  ok(res, await companyService.deleteCompany(authUser(req), req.params.id));
}

export async function options(req: Request, res: Response) {
  ok(res, await companyService.companyOptions(authUser(req)));
}

export async function industries(_req: Request, res: Response) {
  ok(res, await companyService.listIndustries());
}
