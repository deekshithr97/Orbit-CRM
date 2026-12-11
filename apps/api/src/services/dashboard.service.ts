import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { activityScope, ownerScope, taskScope } from '../utils/access.js';
import { monthKey, monthLabel, monthSeries, parseRange } from '../utils/dates.js';
import { DEAL_STAGES, LEAD_STATUSES, OPEN_STAGES } from '../lib/constants.js';
import type { AuthUser } from '../lib/types.js';
import { activityInclude } from './selects.js';

export interface DashboardQuery {
  from?: string;
  to?: string;
}

export async function getDashboard(user: AuthUser, query: DashboardQuery) {
  const now = new Date();
  const defaultFrom = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
  const parsed = parseRange(query.from, query.to);
  const from = parsed.from ?? defaultFrom;
  const to = parsed.to ?? now;

  const contactWhere = ownerScope(user) as Prisma.ContactWhereInput;
  const companyWhere = ownerScope(user) as Prisma.CompanyWhereInput;
  const leadWhere = ownerScope(user) as Prisma.LeadWhereInput;
  const dealWhere = ownerScope(user) as Prisma.DealWhereInput;

  const [
    totalCustomers,
    totalContacts,
    totalLeads,
    openDeals,
    wonDealsInRange,
    convertedLeads,
    pendingTasks,
    stageGroups,
    leadStatusGroups,
    leadsInRange,
    allDealsInRange,
    recentActivities,
    upcomingTasks,
  ] = await Promise.all([
    prisma.company.count({ where: companyWhere }),
    prisma.contact.count({ where: contactWhere }),
    prisma.lead.count({ where: leadWhere }),
    prisma.deal.findMany({ where: { AND: [dealWhere, { stage: { in: [...OPEN_STAGES] } }] }, select: { value: true } }),
    prisma.deal.findMany({
      where: { AND: [dealWhere, { stage: 'WON' }, { closedAt: { gte: from, lte: to } }] },
      select: { value: true, closedAt: true },
    }),
    prisma.lead.count({ where: { AND: [leadWhere, { convertedContactId: { not: null } }] } }),
    prisma.task.count({ where: { AND: [taskScope(user), { status: { not: 'COMPLETED' } }] } }),
    prisma.deal.groupBy({
      by: ['stage'],
      where: dealWhere,
      _count: { _all: true },
      _sum: { value: true },
    }),
    prisma.lead.groupBy({
      by: ['status'],
      where: leadWhere,
      _count: { _all: true },
    }),
    prisma.lead.findMany({
      where: { AND: [leadWhere, { createdAt: { gte: from, lte: to } }] },
      select: { createdAt: true, source: true, status: true },
    }),
    prisma.deal.findMany({
      where: { AND: [dealWhere, { OR: [{ createdAt: { gte: from, lte: to } }, { closedAt: { gte: from, lte: to } }] }] },
      select: { createdAt: true, closedAt: true, stage: true, value: true, title: true, owner: { select: { name: true } } },
    }),
    prisma.activity.findMany({
      where: { AND: [activityScope(user), { occurredAt: { gte: from, lte: to } }] },
      include: activityInclude,
      orderBy: { occurredAt: 'desc' },
      take: 8,
    }),
    prisma.task.findMany({
      where: { AND: [taskScope(user), { status: { not: 'COMPLETED' } }] },
      include: {
        assignee: { select: { id: true, name: true } },
        deal: { select: { id: true, title: true } },
        contact: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { priority: 'desc' }],
      take: 6,
    }),
  ]);

  const pipelineValue = openDeals.reduce((sum, d) => sum + Number(d.value), 0);
  const wonRevenue = wonDealsInRange.reduce((sum, d) => sum + Number(d.value), 0);
  const conversionRate = totalLeads ? Math.round((convertedLeads / totalLeads) * 1000) / 10 : 0;

  const months = monthSeries(from, to);

  const revenueByMonth = new Map(months.map((m) => [m, { revenue: 0, deals: 0 }]));
  for (const deal of wonDealsInRange) {
    if (!deal.closedAt) continue;
    const bucket = revenueByMonth.get(monthKey(deal.closedAt));
    if (bucket) {
      bucket.revenue += Number(deal.value);
      bucket.deals += 1;
    }
  }

  const leadTrend = new Map(months.map((m) => [m, { leads: 0, qualified: 0 }]));
  for (const lead of leadsInRange) {
    const bucket = leadTrend.get(monthKey(lead.createdAt));
    if (bucket) {
      bucket.leads += 1;
      if (lead.status === 'QUALIFIED') bucket.qualified += 1;
    }
  }

  const dealPerformance = new Map(months.map((m) => [m, { won: 0, wonValue: 0, lost: 0, lostValue: 0 }]));
  for (const deal of allDealsInRange) {
    const key = monthKey(deal.closedAt ?? deal.createdAt);
    const bucket = dealPerformance.get(key);
    if (!bucket) continue;
    if (deal.stage === 'WON') {
      bucket.won += 1;
      bucket.wonValue += Number(deal.value);
    } else if (deal.stage === 'LOST') {
      bucket.lost += 1;
      bucket.lostValue += Number(deal.value);
    }
  }

  const pipelineBreakdown = DEAL_STAGES.map((stage) => {
    const group = stageGroups.find((g) => g.stage === stage);
    return {
      stage,
      count: group?._count._all ?? 0,
      value: Number(group?._sum.value ?? 0),
    };
  });

  const leadFunnel = LEAD_STATUSES.map((status) => ({
    status,
    count: leadStatusGroups.find((g) => g.status === status)?._count._all ?? 0,
  }));

  return {
    range: { from: from.toISOString(), to: to.toISOString() },
    metrics: {
      totalCustomers,
      totalContacts,
      totalLeads,
      openOpportunities: openDeals.length,
      pipelineValue,
      wonRevenue,
      conversionRate,
      pendingTasks,
    },
    charts: {
      revenueOverTime: months.map((m) => ({ month: monthLabel(m), key: m, ...(revenueByMonth.get(m) ?? { revenue: 0, deals: 0 }) })),
      leadAcquisition: months.map((m) => ({ month: monthLabel(m), key: m, ...(leadTrend.get(m) ?? { leads: 0, qualified: 0 }) })),
      dealPerformance: months.map((m) => ({ month: monthLabel(m), key: m, ...(dealPerformance.get(m) ?? { won: 0, wonValue: 0, lost: 0, lostValue: 0 }) })),
      pipelineBreakdown,
      leadFunnel,
    },
    recentActivities,
    upcomingTasks,
  };
}
