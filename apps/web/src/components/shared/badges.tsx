import { Badge } from '@/components/ui/badge';
import { classForPriority, classForStatus } from '@/lib/format';
import { humanize } from '@/lib/utils';

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="outline" className={classForStatus(status)}>
      {humanize(status)}
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <Badge variant="outline" className={classForPriority(priority)}>
      {humanize(priority)}
    </Badge>
  );
}
