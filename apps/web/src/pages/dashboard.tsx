import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CalendarClock,
  CheckSquare,
  CircleDollarSign,
  ClipboardList,
  Gauge,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { DashboardData } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { insightsService } from '@/services/insights.service';
import { queryKeys } from '@/lib/query-client';
import { formatCurrency, formatDate, formatPercent } from '@/lib/format';
import { monthStart, today } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { DateRangePicker, type DateRange } from '@/components/shared/date-range';
import { ChartCard, FunnelBars, RevenueAreaChart, BarSeriesChart, DonutChart } from '@/components/charts/charts';
import { ActivityTimeline } from '@/components/shared/activity-timeline';
import { ErrorState } from '@/components/shared/states';
import { PriorityBadge } from '@/components/shared/badges';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/misc';
import { humanize } from '@/lib/utils';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState<DateRange>({ from: monthStart(-11), to: today() });

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: queryKeys.dashboard(range),
    queryFn: () => insightsService.dashboard(range),
  });

  const metrics = data?.metrics;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting()}, ${user?.name?.split(' ')[0] ?? 'there'}`}
        description="Here is how your pipeline and team are performing."
        actions={<DateRangePicker value={range} onChange={setRange} />}
      />

      {isError ? (
        <Card>
          <ErrorState message={error instanceof Error ? error.message : undefined} onRetry={() => void refetch()} />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total customers" value={metrics ? metrics.totalCustomers.toLocaleString() : '—'} icon={Building2} hint="Accounts in your workspace" isLoading={isLoading} />
            <StatCard label="Total contacts" value={metrics ? metrics.totalContacts.toLocaleString() : '—'} icon={Users} accent="neutral" hint="People you can reach" isLoading={isLoading} />
            <StatCard label="Total leads" value={metrics ? metrics.totalLeads.toLocaleString() : '—'} icon={Target} accent="warning" hint="All captured leads" isLoading={isLoading} />
            <StatCard label="Open opportunities" value={metrics ? metrics.openOpportunities.toLocaleString() : '—'} icon={Briefcase} hint="Qualification to negotiation" isLoading={isLoading} />
            <StatCard label="Pipeline value" value={metrics ? formatCurrency(metrics.pipelineValue, { compact: true }) : '—'} icon={CircleDollarSign} hint="Open deal value" isLoading={isLoading} />
            <StatCard label="Won revenue" value={metrics ? formatCurrency(metrics.wonRevenue, { compact: true }) : '—'} icon={TrendingUp} accent="success" hint="Closed deals in range" isLoading={isLoading} />
            <StatCard label="Conversion rate" value={metrics ? formatPercent(metrics.conversionRate) : '—'} icon={Gauge} accent="success" hint="Leads converted to contacts" isLoading={isLoading} />
            <StatCard label="Pending tasks" value={metrics ? metrics.pendingTasks.toLocaleString() : '—'} icon={CheckSquare} accent="warning" hint="Open follow-ups" isLoading={isLoading} />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <ChartCard
              title="Revenue over time"
              description="Won deal value by month"
              className="xl:col-span-2"
              isLoading={isLoading}
              height={280}
              actions={
                <Link to="/reports" className="text-[11px] font-medium text-primary hover:underline">
                  Full report
                </Link>
              }
            >
              <RevenueAreaChart
                data={data?.charts.revenueOverTime ?? []}
                xKey="month"
                height={280}
                series={[{ key: 'revenue', label: 'Revenue' }]}
              />
            </ChartCard>

            <ChartCard title="Pipeline breakdown" description="Deal value by stage" isLoading={isLoading} height={280}>
              <FunnelBars
                data={(data?.charts.pipelineBreakdown ?? []).map((row) => ({ label: humanize(row.stage), count: row.value }))}
                formatValue={(value) => formatCurrency(value, { compact: true })}
                className="pt-1"
              />
            </ChartCard>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <ChartCard title="Lead acquisition" description="New leads and qualified leads" isLoading={isLoading} height={240}>
              <BarSeriesChart
                data={data?.charts.leadAcquisition ?? []}
                xKey="month"
                height={240}
                series={[
                  { key: 'leads', label: 'New leads' },
                  { key: 'qualified', label: 'Qualified' },
                ]}
              />
            </ChartCard>

            <ChartCard title="Lead funnel" description="Distribution by lead status" isLoading={isLoading} height={240}>
              <FunnelBars
                data={(data?.charts.leadFunnel ?? []).map((row) => ({ label: humanize(row.status), count: row.count }))}
                className="pt-1"
              />
            </ChartCard>

            <ChartCard title="Deal performance" description="Won vs lost deals by month" isLoading={isLoading} height={240}>
              <DonutChart
                data={[
                  { name: 'Won', value: data?.charts.dealPerformance.reduce((sum, row) => sum + row.won, 0) ?? 0 },
                  { name: 'Lost', value: data?.charts.dealPerformance.reduce((sum, row) => sum + row.lost, 0) ?? 0 },
                ]}
                nameKey="name"
                valueKey="value"
                height={240}
              />
            </ChartCard>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Recent activities</CardTitle>
                  <CardDescription>Latest customer interactions</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/activities">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <Skeleton key={index} className="h-12 w-full" />
                    ))}
                  </div>
                ) : (
                  <ActivityTimeline activities={data?.recentActivities} compact />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Upcoming follow-ups</CardTitle>
                  <CardDescription>Open tasks sorted by due date</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/tasks">
                    All tasks <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {isLoading &&
                  Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
                {!isLoading && (data?.upcomingTasks.length ?? 0) === 0 && (
                  <div className="flex flex-col items-center gap-2 py-10 text-center">
                    <CheckSquare className="h-5 w-5 text-success" />
                    <p className="text-[13px] font-medium">No open tasks</p>
                    <p className="text-[11px] text-muted-foreground">Everything is up to date.</p>
                  </div>
                )}
                {!isLoading &&
                  data?.upcomingTasks.map((task) => (
                    <div key={task.id} className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{task.title}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <CalendarClock className="h-3 w-3" />
                          {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                          {task.deal ? ` · ${task.deal.title}` : task.contact ? ` · ${task.contact.firstName} ${task.contact.lastName}` : ''}
                        </p>
                      </div>
                      <PriorityBadge priority={task.priority} />
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>

          <Card className="bg-gradient-to-br from-primary/[0.06] to-transparent">
            <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ClipboardList className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[13px] font-semibold">Reports built from live data</p>
                  <p className="text-[12px] text-muted-foreground">Sales, conversion, revenue, pipeline and employee performance — export any table as CSV.</p>
                </div>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to="/reports">Open reports</Link>
              </Button>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export type { DashboardData };
