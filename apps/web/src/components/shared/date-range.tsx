import { CalendarRange } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface DateRange {
  from: string;
  to: string;
}

const PRESETS: Array<{ label: string; days: number }> = [
  { label: '30 days', days: 30 },
  { label: '90 days', days: 90 },
  { label: '12 months', days: 365 },
  { label: 'YTD', days: 0 },
];

function presetRange(days: number): DateRange {
  const to = new Date();
  if (days === 0) {
    const from = new Date(Date.UTC(to.getUTCFullYear(), 0, 1));
    return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
  }
  const from = new Date(to.getTime() - days * 86_400_000);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function DateRangePicker({
  value,
  onChange,
  className,
}: {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2', className)}>
      <div className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1">
        <CalendarRange className="h-3.5 w-3.5 text-muted-foreground" />
        <Input
          type="date"
          value={value.from}
          onChange={(event) => onChange({ ...value, from: event.target.value })}
          className="h-7 w-[130px] border-0 bg-transparent px-1 text-xs shadow-none focus-visible:ring-0"
          aria-label="Start date"
        />
        <span className="text-xs text-muted-foreground">to</span>
        <Input
          type="date"
          value={value.to}
          onChange={(event) => onChange({ ...value, to: event.target.value })}
          className="h-7 w-[130px] border-0 bg-transparent px-1 text-xs shadow-none focus-visible:ring-0"
          aria-label="End date"
        />
      </div>
      <div className="flex items-center gap-1">
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => onChange(presetRange(preset.days))}
            className="rounded-md border border-transparent px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}
