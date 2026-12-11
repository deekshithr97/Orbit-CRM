const currencyFallback = 'INR';
const localeFallback = 'en-IN';

let activeCurrency = currencyFallback;
let activeLocale = localeFallback;

export function setFormatDefaults(currency: string, locale: string) {
  activeCurrency = currency || currencyFallback;
  activeLocale = locale || localeFallback;
}

export function formatCurrency(value: number | string | null | undefined, options?: { compact?: boolean; currency?: string }): string {
  const amount = typeof value === 'string' ? Number(value) : (value ?? 0);
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(activeLocale, {
      style: 'currency',
      currency: options?.currency ?? activeCurrency,
      maximumFractionDigits: options?.compact ? 1 : 0,
      notation: options?.compact ? 'compact' : 'standard',
      compactDisplay: 'short',
    }).format(safe);
  } catch {
    return `${activeCurrency} ${safe.toLocaleString()}`;
  }
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat(activeLocale).format(value ?? 0);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  const safe = Number.isFinite(value ?? NaN) ? (value as number) : 0;
  return `${safe.toFixed(digits).replace(/\.0$/, '')}%`;
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(activeLocale, { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(activeLocale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (Number.isNaN(seconds)) return '—';
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

/** Value for an <input type="date"> from an ISO timestamp. */
export function toDateInputValue(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

/** ISO date for the first day of a month offset from today. */
export function monthStart(offsetMonths = 0): string {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offsetMonths, 1));
  return date.toISOString().slice(0, 10);
}

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function classForStatus(status: string): string {
  switch (status) {
    case 'ACTIVE':
    case 'WON':
    case 'COMPLETED':
      return 'bg-success/10 text-success border-success/25';
    case 'PROSPECT':
    case 'NEW':
    case 'QUALIFICATION':
    case 'TODO':
      return 'bg-primary/10 text-primary border-primary/25';
    case 'CONTACTED':
    case 'IN_PROGRESS':
    case 'PROPOSAL':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'QUALIFIED':
    case 'NEGOTIATION':
      return 'bg-violet-500/10 text-violet-600 border-violet-500/25 dark:text-violet-400';
    case 'UNQUALIFIED':
    case 'LOST':
    case 'INACTIVE':
      return 'bg-destructive/10 text-destructive border-destructive/25';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

export function classForPriority(priority: string): string {
  switch (priority) {
    case 'URGENT':
      return 'bg-destructive/10 text-destructive border-destructive/25';
    case 'HIGH':
      return 'bg-warning/10 text-warning border-warning/30';
    case 'MEDIUM':
      return 'bg-primary/10 text-primary border-primary/25';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}
