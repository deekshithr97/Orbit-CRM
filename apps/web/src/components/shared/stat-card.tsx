import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/misc';

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  trend,
  accent = 'primary',
  isLoading,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
  trend?: number;
  accent?: 'primary' | 'success' | 'warning' | 'destructive' | 'neutral';
  isLoading?: boolean;
}) {
  const accentClasses: Record<string, string> = {
    primary: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    destructive: 'bg-destructive/10 text-destructive',
    neutral: 'bg-muted text-muted-foreground',
  };

  if (isLoading) {
    return (
      <div className="surface p-4">
        <Skeleton className="mb-4 h-8 w-8 rounded-lg" />
        <Skeleton className="mb-2 h-3 w-24" />
        <Skeleton className="h-7 w-20" />
      </div>
    );
  }

  return (
    <div className="surface group p-4 transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between">
        <div className={cn('flex h-8 w-8 items-center justify-center rounded-lg', accentClasses[accent])}>
          <Icon className="h-4 w-4" />
        </div>
        {typeof trend === 'number' && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium',
              trend >= 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
            )}
          >
            {trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
            {Math.abs(trend).toFixed(0)}%
          </span>
        )}
      </div>
      <p className="mt-3 text-[12px] font-medium text-muted-foreground">{label}</p>
      <p className="metric-value mt-0.5">{value}</p>
      {hint && <p className="mt-1 truncate text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}
