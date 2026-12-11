import type { Request, Response } from 'express';
import { getReport, reportToCsv, type ReportKey } from '../services/report.service.js';
import { ok } from '../utils/response.js';
import { authUser, queryString } from '../utils/request.js';

function range(req: Request) {
  return { from: queryString(req, 'from'), to: queryString(req, 'to') };
}

export async function get(req: Request, res: Response) {
  ok(res, await getReport(authUser(req), req.params.type as ReportKey, range(req)));
}

export async function exportCsv(req: Request, res: Response) {
  const data = await getReport(authUser(req), req.params.type as ReportKey, range(req));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="orbit-${data.key}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.status(200).send(reportToCsv(data));
}
