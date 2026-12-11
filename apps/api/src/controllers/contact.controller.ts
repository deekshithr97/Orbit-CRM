import type { Request, Response } from 'express';
import * as contactService from '../services/contact.service.js';
import { created, ok, paginated } from '../utils/response.js';
import { authUser } from '../utils/request.js';

export async function list(req: Request, res: Response) {
  const query = req.query as unknown as Parameters<typeof contactService.listContacts>[1];
  const { rows, total } = await contactService.listContacts(authUser(req), query);
  paginated(res, rows, query.page, query.pageSize, total);
}

export async function get(req: Request, res: Response) {
  ok(res, await contactService.getContact(authUser(req), req.params.id));
}

export async function create(req: Request, res: Response) {
  created(res, await contactService.createContact(authUser(req), req.body));
}

export async function update(req: Request, res: Response) {
  ok(res, await contactService.updateContact(authUser(req), req.params.id, req.body));
}

export async function remove(req: Request, res: Response) {
  ok(res, await contactService.deleteContact(authUser(req), req.params.id));
}

export async function options(req: Request, res: Response) {
  ok(res, await contactService.contactOptions(authUser(req)));
}
