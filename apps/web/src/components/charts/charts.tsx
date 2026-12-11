import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/misc';
import { formatCurrency, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils';

export const CHART_COLORS = ['#6d5ce7', '#14b8a6', '#f59e0b', '#ef4444', '#8b5cf6', '#0ea5e9'];

interface SeriesDef {
  key: string;
  label: string;
  color?: string;
}

const axisProps = {
  stroke: 'hsl(var(--muted-foreground))',
  fontSize: 11,
  tickLine: false,
  axisLine: false,
} as const;

function ChartTooltip({ formatter }: { formatter?: (value: number, name: string) => string }) {
  return (
    <Tooltip
      cursor={{ fill: 'hsl(var(--muted) / 0.6)' }}
      contentStyle={{
        background: 'hsl(var(--popover))',
        border: '1px solid hsl(var(--border))',
        borderRadius: 10,
        fontSize: 12,
        boxShadow: '0 8px 24px -12px rgb(15 23 42 / 0.25)',
        color: 'hsl(var(--popover-foreground))',
      }}
      labelStyle={{ color: 'hsl(var(--muted-foreground))', marginBottom: 4, fontSize: 11 }}
      formatter={(value, name) => {
        const numeric = typeof value === 'number' ? value : Number(value);
        return [formatter ? formatter(numeric, String(name)) : formatNumber(numeric), name as string];
      }}
    />
  );
}

export function ChartCard({
  title,
  description,
  actions,
  children,
  isLoading,
  height = 260,
  className,
  contentClassName,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  isLoading?: boolean;
  height?: number;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <div className="space-y-1">
          <CardTitle>{title}</CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        {actions}
      </CardHeader>
      <CardContent className={contentClassName}>
        {isLoading ? (
          <Skeleton style={{ height }} className="w-full" />
        ) : (
          <div style={{ height }} className="w-full">
            {children}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function RevenueAreaChart({
  data,
  xKey,
  series,
  height = 260,
  currency = true,
  stacked,
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesDef[];
  height?: number;
  currency?: boolean;
  stacked?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <defs>
          {series.map((s, index) => (
            <linearGradient key={s.key} id={`orbit-fill-${s.key}-${index}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={s.color ?? CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0.28} />
              <stop offset="95%" stopColor={s.color ?? CHART_COLORS[index % CHART_COLORS.length]} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={xKey} {...axisProps} dy={6} />
        <YAxis {...axisProps} width={60} tickFormatter={(v: number) => (currency ? formatCurrency(v, { compact: true }) : formatNumber(v))} />
        <ChartTooltip formatter={(value) => (currency ? formatCurrency(value) : formatNumber(value))} />
        {series.map((s, index) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color ?? CHART_COLORS[index % CHART_COLORS.length]}
            strokeWidth={2}
            fill={`url(#orbit-fill-${s.key}-${index})`}
            stackId={stacked ? '1' : undefined}
            activeDot={{ r: 4, strokeWidth: 0 }}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BarSeriesChart({
  data,
  xKey,
  series,
  height = 260,
  currency = false,
  layout = 'horizontal',
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesDef[];
  height?: number;
  currency?: boolean;
  layout?: 'horizontal' | 'vertical';
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={layout} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barGap={4}>
        <CartesianGrid strokeDasharray="3 3" vertical={layout === 'vertical'} horizontal={layout === 'horizontal'} stroke="hsl(var(--border))" />
        {layout === 'horizontal' ? (
          <>
            <XAxis dataKey={xKey} {...axisProps} dy={6} interval={0} />
            <YAxis {...axisProps} width={60} tickFormatter={(v: number) => (currency ? formatCurrency(v, { compact: true }) : formatNumber(v))} />
          </>
        ) : (
          <>
            <XAxis type="number" {...axisProps} tickFormatter={(v: number) => (currency ? formatCurrency(v, { compact: true }) : formatNumber(v))} />
            <YAxis type="category" dataKey={xKey} {...axisProps} width={110} />
          </>
        )}
        <ChartTooltip formatter={(value) => (currency ? formatCurrency(value) : formatNumber(value))} />
        {series.map((s, index) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            name={s.label}
            fill={s.color ?? CHART_COLORS[index % CHART_COLORS.length]}
            radius={layout === 'vertical' ? [0, 6, 6, 0] : [5, 5, 0, 0]}
            isAnimationActive={false}
            maxBarSize={layout === 'vertical' ? 18 : 34}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LineSeriesChart({
  data,
  xKey,
  series,
  height = 260,
  currency = false,
}: {
  data: Array<Record<string, string | number>>;
  xKey: string;
  series: SeriesDef[];
  height?: number;
  currency?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
        <XAxis dataKey={xKey} {...axisProps} dy={6} />
        <YAxis {...axisProps} width={60} tickFormatter={(v: number) => (currency ? formatCurrency(v, { compact: true }) : formatNumber(v))} />
        <ChartTooltip formatter={(value) => (currency ? formatCurrency(value) : formatNumber(value))} />
        {series.map((s, index) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.color ?? CHART_COLORS[index % CHART_COLORS.length]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0 }}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({
  data,
  nameKey,
  valueKey,
  height = 260,
  currency = false,
}: {
  data: Array<Record<string, string | number>>;
  nameKey: string;
  valueKey: string;
  height?: number;
  currency?: boolean;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius="55%" outerRadius="82%" paddingAngle={3} strokeWidth={0} isAnimationActive={false}>
          {data.map((_, index) => (
            <Cell key={index} fill={CHART_COLORS[index % CHART_COLORS.length]} />
          ))}
        </Pie>
        <ChartTooltip formatter={(value) => (currency ? formatCurrency(value) : formatNumber(value))} />
        <Legend
          verticalAlign="bottom"
          iconType="circle"
          iconSize={8}
          formatter={(value) => <span style={{ color: 'hsl(var(--muted-foreground))', fontSize: 11 }}>{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function FunnelBars({
  data,
  valueKey = 'count',
  nameKey = 'label',
  formatValue,
  className,
}: {
  data: Array<Record<string, string | number>>;
  valueKey?: string;
  nameKey?: string;
  formatValue?: (value: number) => string;
  className?: string;
}) {
  const max = Math.max(...data.map((d) => Number(d[valueKey]) || 0), 1);
  return (
    <div className={cn('space-y-3', className)}>
      {data.map((row, index) => {
        const value = Number(row[valueKey]) || 0;
        const width = Math.max((value / max) * 100, value > 0 ? 4 : 0);
        return (
          <div key={String(row[nameKey])} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground">{row[nameKey]}</span>
              <span className="tabular-nums text-muted-foreground">{formatValue ? formatValue(value) : formatNumber(value)}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${width}%`, background: CHART_COLORS[index % CHART_COLORS.length] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
