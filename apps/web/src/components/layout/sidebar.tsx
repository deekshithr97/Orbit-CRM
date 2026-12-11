import { NavLink } from 'react-router-dom';
import { ChevronRight, LogOut, X } from 'lucide-react';
import { BrandLockup } from './brand';
import { NAV_SECTIONS } from './navigation';
import { useAuth } from '@/hooks/use-auth';
import { cn, initials } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrator',
  SALES_MANAGER: 'Sales manager',
  SALES_REP: 'Sales representative',
};

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { user, logout, settings } = useAuth();

  return (
    <aside className="flex h-full w-[248px] shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between px-5">
        <NavLink to="/" onClick={onClose} aria-label="Orbit CRM home">
          <BrandLockup />
        </NavLink>
        {onClose && (
          <Button variant="ghost" size="icon-sm" onClick={onClose} className="text-sidebar-foreground hover:bg-white/10" aria-label="Close menu">
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section) => {
          const items = section.items.filter((item) => !item.roles || (user && item.roles.includes(user.role)));
          if (!items.length) return null;
          return (
            <div key={section.title}>
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-muted/80">
                {section.title}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-sidebar-muted transition-colors hover:bg-white/[0.06] hover:text-sidebar-foreground',
                          isActive && 'bg-white/[0.08] text-sidebar-foreground',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={cn(
                              'absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-transparent transition-colors',
                              isActive && 'bg-[hsl(var(--sidebar-active))]',
                            )}
                          />
                          <item.icon className="h-4 w-4 shrink-0" />
                          <span className="flex-1 truncate">{item.label}</span>
                          <ChevronRight
                            className={cn('h-3 w-3 opacity-0 transition-opacity group-hover:opacity-40', isActive && 'opacity-40')}
                          />
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
          <Avatar className="h-8 w-8 ring-1 ring-white/10">
            <AvatarFallback className="bg-white/10 text-sidebar-foreground">{initials(user?.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium">{user?.name}</p>
            <p className="truncate text-[10.5px] text-sidebar-muted">{user ? ROLE_LABEL[user.role] : ''}</p>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-md p-1.5 text-sidebar-muted transition-colors hover:bg-white/10 hover:text-sidebar-foreground"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
        <p className="px-2 pt-1 text-[10px] text-sidebar-muted/70">{settings?.currency ?? 'INR'} · {settings?.companyName ?? 'Orbit CRM'}</p>
      </div>
    </aside>
  );
}
