import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { ApiError } from '../utils/api-error.js';
import { activityScope, isManager, ownerScope, taskScope } from '../utils/access.js';
import { monthKey, monthLabel, monthSeries, parseRange } from '../utils/dates.js';
import { DEAL_STAGES, OPEN_STAGES } from '../lib/constants.js';
import type { AuthUser } from '../lib/types.js';

export const REPORT_KEYS = [
  'sales-performance',
  'lead-conversion',
  'revenue',
  'deal-performance',
  'employee-performance',
  'customer-growth',
  'pipeline',
] as const;

export type ReportKey = (typeof REPORT_KEYS)[number];

type Format = 'currency' | 'number' | 'percent';

interface Metric {
  key: string;
  label: string;
  value: number;
  format: Format;
}

interface Chart {
  type: 'line' | 'bar' | 'area' | 'pie';
  xKey: string;
  data: Array<Record<string, string | number>>;
  series: Array<{ key: string; label: string }>;
}

interface ReportResult {
  key: ReportKey;
  title: string;
  description: string;
  range: { from: string; to: string };
  metrics: Metric[];
  chart: Chart;
  table: { columns: Array<{ key: string; label: string; format?: Format }>; rows: Array<Record<string, unknown>> };
}

const TITLES: Record<ReportKey, { title: string; description: string }> = {
  'sales-performance': { title: 'Sales performance', description: 'Closed revenue and deal activity over the selected period.' },
  'lead-conversion': { title: 'Lead conversion', description: 'Lead sources, conversion rates and qualified pipeline.' },
  revenue: { title: 'Revenue', description: 'Won revenue by month and by sales representative.' },
  'deal-performance': { title: 'Deal performance', description: 'Stage distribution, win rate and average sales cycle.' },
  'employee-performance': { title: 'Employee performance', description: 'Revenue, activity and task output per team member.' },
  'customer-growth': { title: 'Customer growth', description: 'New accounts and contacts added over time.' },
  pipeline: { title: 'Sales pipeline', description: 'Open pipeline value, coverage by stage and weighted forecast.' },
};

const pct = (part: number, total: number) => (total ? Math.round((part / total) * 1000) / 10 : 0);

export async function getReport(user: AuthUser, key: ReportKey, query: { from?: string; to?: string }): Promise<ReportResult> {
  if (!REPORT_KEYS.includes(key)) throw ApiError.notFound('Report');

  const now = new Date();
  const defaultFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const parsed = parseRange(query.from, query.to);
  const from = parsed.from ?? defaultFrom;
  const to = parsed.to ?? now;

  const contactWhere = ownerScope(user) as Prisma.ContactWhereInput;
  const companyWhere = ownerScope(user) as Prisma.CompanyWhereInput;
  const leadWhere = ownerScope(user) as Prisma.LeadWhereInput;
  const dealWhere = ownerScope(user) as Prisma.DealWhereInput;
  const taskWhere = taskScope(user);

  const months = monthSeries(from, to);
  const emptyMonths = () => new Map(months.map((m) => [m, { revenue: 0, won: 0, lost: 0, leads: 0, companies: 0, contacts: 0 }]));

  const [deals, leads, companies, contacts, users, activities, tasks] = await Promise.all([
    prisma.deal.findMany({
      where: dealWhere,
      include: { owner: { select: { id: true, name: true } }, company: { select: { id: true, name: true } }, contact: { select: { id: true, firstName: true, lastName: true } } },
    }),
    prisma.lead.findMany({ where: leadWhere, include: { owner: { select: { id: true, name: true } } } }),
    prisma.company.findMany({ where: companyWhere, select: { id: true, name: true, industry: true, createdAt: true, annualRevenue: true, owner: { select: { id: true, name: true } } } }),
    prisma.contact.findMany({ where: contactWhere, select: { id: true, createdAt: true, status: true } }),
    prisma.user.findMany({ where: isManager(user) ? { isActive: true } : { isActive: true, id: user.id }, select: { id: true, name: true, role: true } }),
    prisma.activity.findMany({ where: { AND: [activityScope(user), { occurredAt: { gte: from, lte: to } }] }, select: { id: true, userId: true, type: true } }),
    prisma.task.findMany({ where: taskWhere, select: { id: true, assigneeId: true, status: true, completedAt: true } }),
  ]);

  const inRange = (d: Date | null | undefined) => !!d && d >= from && d <= to;
  const relevantDeals = deals.filter((d) => inRange(d.closedAt) || inRange(d.createdAt));
  const wonInRange = deals.filter((d) => d.stage === 'WON' && inRange(d.closedAt));
  const lostInRange = deals.filter((d) => d.stage === 'LOST' && inRange(d.closedAt));
  const openDeals = deals.filter((d) => (OPEN_STAGES as readonly string[]).includes(d.stage));
  const leadsInRange = leads.filter((l) => inRange(l.createdAt));

  const months_ = emptyMonths();
  for (const deal of wonInRange) {
    const bucket = months_.get(monthKey(deal.closedAt!));
    if (bucket) {
      bucket.revenue += Number(deal.value);
      bucket.won += 1;
    }
  }
  for (const deal of lostInRange) {
    const bucket = months_.get(monthKey(deal.closedAt!));
    if (bucket) bucket.lost += 1;
  }
  for (const lead of leadsInRange) {
    const bucket = months_.get(monthKey(lead.createdAt));
    if (bucket) bucket.leads += 1;
  }
  for (const company of companies) {
    if (!inRange(company.createdAt)) continue;
    const bucket = months_.get(monthKey(company.createdAt));
    if (bucket) bucket.companies += 1;
  }
  for (const contact of contacts) {
    if (!inRange(contact.createdAt)) continue;
    const bucket = months_.get(monthKey(contact.createdAt));
    if (bucket) bucket.contacts += 1;
  }

  const monthly = months.map((m) => ({ month: monthLabel(m), ...(months_.get(m) ?? { revenue: 0, won: 0, lost: 0, leads: 0, companies: 0, contacts: 0 }) }));

  const wonRevenue = wonInRange.reduce((s, d) => s + Number(d.value), 0);
  const openValue = openDeals.reduce((s, d) => s + Number(d.value), 0);
  const closedCount = wonInRange.length + lostInRange.length;

  const base = {
    key,
    title: TITLES[key].title,
    description: TITLES[key].description,
    range: { from: from.toISOString(), to: to.toISOString() },
  };

  if (key === 'sales-performance') {
    const activitiesByUser = new Map<string, number>();
    for (const a of activities) activitiesByUser.set(a.userId, (activitiesByUser.get(a.userId) ?? 0) + 1);

    return {
      ...base,
      metrics: [
        { key: 'wonRevenue', label: 'Won revenue', value: wonRevenue, format: 'currency' },
        { key: 'wonDeals', label: 'Deals won', value: wonInRange.length, format: 'number' },
        { key: 'winRate', label: 'Win rate', value: pct(wonInRange.length, closedCount), format: 'percent' },
        { key: 'avgDeal', label: 'Average deal value', value: wonInRange.length ? Math.round(wonRevenue / wonInRange.length) : 0, format: 'currency' },
      ],
      chart: {
        type: 'area',
        xKey: 'month',
        data: monthly,
        series: [
          { key: 'revenue', label: 'Won revenue' },
          { key: 'won', label: 'Deals won' },
        ],
      },
      table: {
        columns: [
          { key: 'name', label: 'Sales representative' },
          { key: 'wonDeals', label: 'Deals won', format: 'number' },
          { key: 'revenue', label: 'Revenue', format: 'currency' },
          { key: 'activities', label: 'Activities', format: 'number' },
        ],
        rows: users.map((u) => {
          const userWon = wonInRange.filter((d) => d.ownerId === u.id);
          return {
            name: u.name,
            wonDeals: userWon.length,
            revenue: userWon.reduce((s, d) => s + Number(d.value), 0),
            activities: activitiesByUser.get(u.id) ?? 0,
          };
        }),
      },
    };
  }

  if (key === 'lead-conversion') {
    const sources = Array.from(new Set(leads.map((l) => l.source)));
    const rows = sources.map((source) => {
      const group = leads.filter((l) => l.source === source);
      const converted = group.filter((l) => l.convertedContactId).length;
      const qualified = group.filter((l) => l.status === 'QUALIFIED').length;
      return {
        source,
        leads: group.length,
        qualified,
        converted,
        rate: pct(converted, group.length),
        value: group.reduce((s, l) => s + Number(l.value), 0),
      };
    });

    return {
      ...base,
      metrics: [
        { key: 'leads', label: 'Total leads', value: leadsInRange.length, format: 'number' },
        { key: 'qualified', label: 'Qualified', value: leadsInRange.filter((l) => l.status === 'QUALIFIED').length, format: 'number' },
        { key: 'converted', label: 'Converted', value: leadsInRange.filter((l) => l.convertedContactId).length, format: 'number' },
        { key: 'rate', label: 'Conversion rate', value: pct(leadsInRange.filter((l) => l.convertedContactId).length, leadsInRange.length), format: 'percent' },
      ],
      chart: {
        type: 'bar',
        xKey: 'source',
        data: rows.map((r) => ({ source: r.source.replace('_', ' '), leads: r.leads, converted: r.converted })),
        series: [
          { key: 'leads', label: 'Leads' },
          { key: 'converted', label: 'Converted' },
        ],
      },
      table: {
        columns: [
          { key: 'source', label: 'Source' },
          { key: 'leads', label: 'Leads', format: 'number' },
          { key: 'qualified', label: 'Qualified', format: 'number' },
          { key: 'converted', label: 'Converted', format: 'number' },
          { key: 'rate', label: 'Conversion %', format: 'percent' },
          { key: 'value', label: 'Lead value', format: 'currency' },
        ],
        rows,
      },
    };
  }

  if (key === 'revenue') {
    const byOwner = new Map<string, { name: string; revenue: number; deals: number }>();
    for (const deal of wonInRange) {
      const id = deal.ownerId ?? 'unassigned';
      const name = deal.owner?.name ?? 'Unassigned';
      const row = byOwner.get(id) ?? { name, revenue: 0, deals: 0 };
      row.revenue += Number(deal.value);
      row.deals += 1;
      byOwner.set(id, row);
    }
    const rows = Array.from(byOwner.entries())
      .map(([id, row]) => ({ id, ...row }))
      .sort((a, b) => b.revenue - a.revenue);

    return {
      ...base,
      metrics: [
        { key: 'revenue', label: 'Won revenue', value: wonRevenue, format: 'currency' },
        { key: 'deals', label: 'Won deals', value: wonInRange.length, format: 'number' },
        { key: 'avg', label: 'Average deal value', value: wonInRange.length ? Math.round(wonRevenue / wonInRange.length) : 0, format: 'currency' },
        { key: 'open', label: 'Open pipeline', value: openValue, format: 'currency' },
      ],
      chart: {
        type: 'area',
        xKey: 'month',
        data: monthly,
        series: [{ key: 'revenue', label: 'Won revenue' }],
      },
      table: {
        columns: [
          { key: 'name', label: 'Owner' },
          { key: 'deals', label: 'Deals won', format: 'number' },
          { key: 'revenue', label: 'Revenue', format: 'currency' },
        ],
        rows,
      },
    };
  }

  if (key === 'deal-performance') {
    const rows = DEAL_STAGES.map((stage) => {
      const group = deals.filter((d) => d.stage === stage);
      return {
        stage,
        deals: group.length,
        value: group.reduce((s, d) => s + Number(d.value), 0),
        share: pct(group.length, deals.length),
      };
    });
    const wonCycles = wonInRange
      .filter((d) => d.closedAt)
      .map((d) => Math.max(0, Math.round((d.closedAt!.getTime() - d.createdAt.getTime()) / 86_400_000)));
    const avgCycle = wonCycles.length ? Math.round(wonCycles.reduce((s, c) => s + c, 0) / wonCycles.length) : 0;

    return {
      ...base,
      metrics: [
        { key: 'total', label: 'Total deals', value: deals.length, format: 'number' },
        { key: 'winRate', label: 'Win rate', value: pct(wonInRange.length, closedCount), format: 'percent' },
        { key: 'avgDeal', label: 'Average deal value', value: deals.length ? Math.round(deals.reduce((s, d) => s + Number(d.value), 0) / deals.length) : 0, format: 'currency' },
        { key: 'avgCycle', label: 'Average cycle (days)', value: avgCycle, format: 'number' },
      ],
      chart: {
        type: 'bar',
        xKey: 'stage',
        data: rows.map((r) => ({ stage: r.stage, deals: r.deals, value: r.value })),
        series: [
          { key: 'deals', label: 'Deals' },
          { key: 'value', label: 'Value' },
        ],
      },
      table: {
        columns: [
          { key: 'stage', label: 'Stage' },
          { key: 'deals', label: 'Deals', format: 'number' },
          { key: 'value', label: 'Value', format: 'currency' },
          { key: 'share', label: 'Share %', format: 'percent' },
        ],
        rows,
      },
    };
  }

  if (key === 'employee-performance') {
    const rows = users.map((u) => {
      const owned = relevantDeals.filter((d) => d.ownerId === u.id);
      const won = owned.filter((d) => d.stage === 'WON');
      const completedTasks = tasks.filter((t) => t.assigneeId === u.id && t.status === 'COMPLETED').length;
      const totalTasks = tasks.filter((t) => t.assigneeId === u.id).length;
      return {
        name: u.name,
        role: u.role.replace('_', ' '),
        deals: owned.length,
        won: won.length,
        revenue: won.reduce((s, d) => s + Number(d.value), 0),
        activities: activities.filter((a) => a.userId === u.id).length,
        tasks: `${completedTasks}/${totalTasks}`,
        completion: pct(completedTasks, totalTasks),
      };
    }).sort((a, b) => b.revenue - a.revenue);

    return {
      ...base,
      metrics: [
        { key: 'teamRevenue', label: 'Team revenue', value: rows.reduce((s, r) => s + r.revenue, 0), format: 'currency' },
        { key: 'teamDeals', label: 'Deals won', value: rows.reduce((s, r) => s + r.won, 0), format: 'number' },
        { key: 'activities', label: 'Activities logged', value: activities.length, format: 'number' },
        { key: 'tasksDone', label: 'Tasks completed', value: tasks.filter((t) => t.status === 'COMPLETED').length, format: 'number' },
      ],
      chart: {
        type: 'bar',
        xKey: 'name',
        data: rows.map((r) => ({ name: r.name, revenue: r.revenue, won: r.won })),
        series: [
          { key: 'revenue', label: 'Revenue' },
          { key: 'won', label: 'Deals won' },
        ],
      },
      table: {
        columns: [
          { key: 'name', label: 'Employee' },
          { key: 'role', label: 'Role' },
          { key: 'deals', label: 'Assigned deals', format: 'number' },
          { key: 'won', label: 'Deals won', format: 'number' },
          { key: 'revenue', label: 'Revenue', format: 'currency' },
          { key: 'activities', label: 'Activities', format: 'number' },
          { key: 'tasks', label: 'Tasks done' },
          { key: 'completion', label: 'Task completion %', format: 'percent' },
        ],
        rows,
      },
    };
  }

  if (key === 'customer-growth') {
    let cumulative = companies.filter((c) => c.createdAt < from).length;
    const growth = monthly.map((m) => {
      cumulative += m.companies;
      return { month: m.month, newCompanies: m.companies, newContacts: m.contacts, customers: cumulative };
    });

    return {
      ...base,
      metrics: [
        { key: 'newCompanies', label: 'New accounts', value: companies.filter((c) => inRange(c.createdAt)).length, format: 'number' },
        { key: 'newContacts', label: 'New contacts', value: contacts.filter((c) => inRange(c.createdAt)).length, format: 'number' },
        { key: 'totalCompanies', label: 'Total accounts', value: companies.length, format: 'number' },
        { key: 'activeContacts', label: 'Active contacts', value: contacts.filter((c) => c.status === 'ACTIVE').length, format: 'number' },
      ],
      chart: {
        type: 'line',
        xKey: 'month',
        data: growth,
        series: [
          { key: 'customers', label: 'Total accounts' },
          { key: 'newCompanies', label: 'New accounts' },
        ],
      },
      table: {
        columns: [
          { key: 'industry', label: 'Industry' },
          { key: 'companies', label: 'Accounts', format: 'number' },
          { key: 'revenue', label: 'Annual revenue', format: 'currency' },
        ],
        rows: Array.from(new Set(companies.map((c) => c.industry ?? 'Unspecified'))).map((industry) => {
          const group = companies.filter((c) => (c.industry ?? 'Unspecified') === industry);
          return {
            industry,
            companies: group.length,
            revenue: group.reduce((s, c) => s + Number(c.annualRevenue ?? 0), 0),
          };
        }),
      },
    };
  }

  // pipeline
  const probability: Record<string, number> = { QUALIFICATION: 25, PROPOSAL: 50, NEGOTIATION: 75 };
  const rows = OPEN_STAGES.map((stage) => {
    const group = openDeals.filter((d) => d.stage === stage);
    const value = group.reduce((s, d) => s + Number(d.value), 0);
    return {
      stage,
      deals: group.length,
      value,
      probability: probability[stage],
      weighted: Math.round((value * probability[stage]) / 100),
    };
  });

  return {
    ...base,
    metrics: [
      { key: 'openValue', label: 'Open pipeline', value: openValue, format: 'currency' },
      { key: 'openDeals', label: 'Open deals', value: openDeals.length, format: 'number' },
      { key: 'weighted', label: 'Weighted forecast', value: rows.reduce((s, r) => s + r.weighted, 0), format: 'currency' },
      { key: 'avgDeal', label: 'Average open deal', value: openDeals.length ? Math.round(openValue / openDeals.length) : 0, format: 'currency' },
    ],
    chart: {
      type: 'pie',
      xKey: 'stage',
      data: rows.map((r) => ({ stage: r.stage, value: r.value })),
      series: [{ key: 'value', label: 'Pipeline value' }],
    },
    table: {
      columns: [
        { key: 'stage', label: 'Stage' },
        { key: 'deals', label: 'Deals', format: 'number' },
        { key: 'value', label: 'Value', format: 'currency' },
        { key: 'probability', label: 'Probability %', format: 'percent' },
        { key: 'weighted', label: 'Weighted value', format: 'currency' },
      ],
      rows,
    },
  };
}

export function reportToCsv(report: ReportResult): string {
  const { columns, rows } = report.table;
  const escape = (value: unknown) => {
    const str = value === null || value === undefined ? '' : String(value);
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const body = rows.map((row) => columns.map((c) => escape(row[c.key])).join(',')).join('\n');
  return `${header}\n${body}`;
}
