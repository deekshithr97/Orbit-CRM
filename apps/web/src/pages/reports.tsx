import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { insightsService } from '@/services/insights.service';
import { queryKeys } from '@/lib/query-client';
import { formatCurrency, formatNumber, formatPercent, monthStart, today } from '@/lib/format';
import { errorMessage } from '@/lib/api';
import { PageHeader } from '@/components/shared/page-header';
import { DateRangePicker, type DateRange } from '@/components/shared/date-range';
import { ChartCard, BarSeriesChart, DonutChart, LineSeriesChart, RevenueAreaChart } from '@/components/charts/charts';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { ReportColumn } from '@/types';

const REPORTS = [
  { key: 'sales-performance', label: 'Sales performance' },
  { key: 'lead-conversion', label: 'Lead conversion' },
  { key: 'revenue', label: 'Revenue' },
  { key: 'deal-performance', label: 'Deal performance' },
  { key: 'employee-performance', label: 'Employee performance' },
  { key: 'customer-growth', label: 'Customer growth' },
  { key: 'pipeline', label: 'Sales pipeline' },
];

function formatCell(value: unknown, column: ReportColumn): string {
  if (value === null || value === undefined || value === '') return '—';
  if (column.format === 'currency') return formatCurrency(Number(value));
  if (column.format === 'number') return formatNumber(Number(value));
  if (column.format === 'percent') return formatPercent(Number(value));
  return String(value);
}

export function ReportsPage() {
  const [active, setActive] = useState(REPORTS[0].key);
  const [range, setRange] = useState<DateRange>({ from: monthStart(-11), to: today() });
  const [exporting, setExporting] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.report(active, range),
    queryFn: () => insightsService.report(active, range),
  });

  const report = query.data;

  const handleExport = async () => {
    setExporting(true);
    try {
      await insightsService.exportReport(active, range);
      toast.success('CSV exported');
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Reports & analytics"
        description="Interactive reports calculated from live PostgreSQL data."
        actions={
          <>
            <DateRangePicker value={range} onChange={setRange} />
            <Button variant="outline" size="sm" onClick={() => void handleExport()} disabled={exporting || !report}>
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
        <nav className="space-y-1">
          {REPORTS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setActive(item.key)}
              className={cn(
                'w-full rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors',
                active === item.key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="space-y-4">
          {query.isLoading && (
            <Card>
              <LoadingState label="Building report" />
            </Card>
          )}

          {query.isError && (
            <Card>
              <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
            </Card>
          )}

          {report && (
            <>
              <Card>
                <CardContent className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-semibold">{report.title}</h2>
                      <p className="text-[12px] text-muted-foreground">{report.description}</p>
                    </div>
                    <span className="rounded-md bg-muted px-2 py-1 text-[10.5px] font-medium text-muted-foreground">
                      {new Date(report.range.from).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })} –{' '}
                      {new Date(report.range.to).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {report.metrics.map((metric) => (
                      <div key={metric.key} className="rounded-lg border border-border bg-muted/30 p-3">
                        <p className="text-[11px] font-medium text-muted-foreground">{metric.label}</p>
                        <p className="mt-1 font-display text-lg font-semibold tabular-nums">
                          {metric.format === 'currency'
                            ? formatCurrency(metric.value, { compact: true })
                            : metric.format === 'percent'
                              ? formatPercent(metric.value)
                              : formatNumber(metric.value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <ChartCard title={`${report.title} trend`} description="Hover for exact values" height={280}>
                {report.chart.type === 'area' && (
                  <RevenueAreaChart data={report.chart.data} xKey={report.chart.xKey} series={report.chart.series} height={280} currency={report.chart.series.some((s) => s.key === 'revenue' || s.key === 'value')} />
                )}
                {report.chart.type === 'bar' && (
                  <BarSeriesChart
                    data={report.chart.data}
                    xKey={report.chart.xKey}
                    series={report.chart.series}
                    height={280}
                    currency={report.chart.series.some((s) => s.key === 'value' || s.key === 'revenue')}
                  />
                )}
                {report.chart.type === 'line' && (
                  <LineSeriesChart data={report.chart.data} xKey={report.chart.xKey} series={report.chart.series} height={280} />
                )}
                {report.chart.type === 'pie' && (
                  <DonutChart data={report.chart.data} nameKey={report.chart.xKey} valueKey={report.chart.series[0]?.key ?? 'value'} height={280} currency />
                )}
              </ChartCard>

              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-5 py-3">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                    <p className="text-[13px] font-semibold">Detail</p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => void handleExport()} disabled={exporting}>
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                </div>
                {report.table.rows.length === 0 ? (
                  <p className="py-10 text-center text-[13px] text-muted-foreground">No rows for this period.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        {report.table.columns.map((column) => (
                          <TableHead key={column.key}>{column.label}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {report.table.rows.map((row, index) => (
                        <TableRow key={index}>
                          {report.table.columns.map((column) => (
                            <TableCell key={column.key} className={cn('text-[12.5px]', column.format && 'tabular-nums')}>
                              {formatCell(row[column.key], column)}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
