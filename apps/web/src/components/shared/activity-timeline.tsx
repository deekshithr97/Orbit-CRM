import { Calendar, Mail, MessageSquare, Phone } from 'lucide-react';
import type { Activity } from '@/types';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { EmptyState } from './states';

const ICONS = {
  CALL: Phone,
  EMAIL: Mail,
  MEETING: Calendar,
  NOTE: MessageSquare,
} as const;

const TONES = {
  CALL: 'bg-primary/10 text-primary',
  EMAIL: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  MEETING: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
  NOTE: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
} as const;

export function ActivityTimeline({
  activities,
  compact,
  emptyTitle = 'No activity yet',
  emptyDescription = 'Log a call, email or meeting to start the history.',
}: {
  activities: Activity[] | undefined;
  compact?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  if (!activities || activities.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} className="py-10" />;
  }

  return (
    <ol className={cn('relative space-y-4', !compact && 'pl-1')}>
      {activities.map((activity, index) => {
        const Icon = ICONS[activity.type] ?? MessageSquare;
        return (
          <li key={activity.id} className="relative flex gap-3">
            <div className="relative flex flex-col items-center">
              <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', TONES[activity.type])}>
                <Icon className="h-3.5 w-3.5" />
              </span>
              {index < activities.length - 1 && <span className="mt-1 w-px flex-1 bg-border" />}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <p className="truncate text-[13px] font-medium text-foreground">{activity.subject}</p>
                <span className="text-[11px] text-muted-foreground">· {formatDateTime(activity.occurredAt)}</span>
              </div>
              {activity.description && (
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{activity.description}</p>
              )}
              <p className="mt-1 text-[11px] text-muted-foreground">
                {activity.user?.name ?? 'Unknown'}
                {activity.deal ? ` · ${activity.deal.title}` : activity.company ? ` · ${activity.company.name}` : ''}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
