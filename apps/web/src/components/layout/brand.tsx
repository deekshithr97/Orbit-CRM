import { cn } from '@/lib/utils';

export function OrbitMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={cn('h-8 w-8', className)} aria-hidden>
      <rect width="32" height="32" rx="9" fill="currentColor" className="text-primary" />
      <circle cx="16" cy="16" r="5" fill="white" />
      <ellipse cx="16" cy="16" rx="11" ry="6" stroke="white" strokeOpacity="0.7" strokeWidth="1.6" transform="rotate(-28 16 16)" />
      <circle cx="25.5" cy="10.5" r="2.2" fill="#7ee0c9" />
    </svg>
  );
}

export function BrandLockup({ collapsed }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <OrbitMark />
      {!collapsed && (
        <div className="leading-tight">
          <p className="font-display text-[15px] font-semibold tracking-tight text-sidebar-foreground">Orbit CRM</p>
          <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-sidebar-muted">Revenue workspace</p>
        </div>
      )}
    </div>
  );
}
