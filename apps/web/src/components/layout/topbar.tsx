import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bell, CheckSquare, LogOut, Menu, Moon, Plus, Settings, Sun, User as UserIcon } from 'lucide-react';
import type { Theme, Task } from '@/types';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { tasksService } from '@/services/tasks.service';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/utils';
import { formatDate } from '@/lib/format';

const THEME_ORDER: Theme[] = ['light', 'dark', 'system'];

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate();
  const { user, logout, settings, isManager } = useAuth();
  const { theme, resolvedTheme, setTheme } = useTheme();

  const { data: taskStats } = useQuery({
    queryKey: ['tasks', 'stats'],
    queryFn: () => tasksService.stats(),
    staleTime: 30_000,
  });

  const { data: overdueTasks } = useQuery({
    queryKey: ['tasks', 'overdue-preview'],
    queryFn: async () => {
      const result = await tasksService.list({ pageSize: 4, overdue: 'true', order: 'asc', sort: 'dueDate' });
      return result.data as Task[];
    },
    staleTime: 30_000,
  });

  const cycleTheme = () => {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    setTheme(next);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
      <Button variant="ghost" size="icon-sm" onClick={onMenuClick} className="lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="hidden min-w-0 sm:block">
        <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Workspace</p>
        <p className="truncate text-[13px] font-semibold">{settings?.companyName ?? 'Orbit CRM'}</p>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="relative" aria-label="Notifications">
              <Bell className="h-4 w-4" />
              {taskStats && taskStats.overdue > 0 && (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-destructive" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>Overdue follow-ups</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {overdueTasks && overdueTasks.length > 0 ? (
              overdueTasks.map((task) => (
                <DropdownMenuItem key={task.id} asChild>
                  <Link to="/tasks" className="flex flex-col items-start gap-0.5">
                    <span className="text-[13px] font-medium">{task.title}</span>
                    <span className="text-[11px] text-destructive">Due {formatDate(task.dueDate)}</span>
                  </Link>
                </DropdownMenuItem>
              ))
            ) : (
              <div className="px-2 py-6 text-center text-xs text-muted-foreground">No overdue tasks. Nice work.</div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" className="h-8 gap-1.5 px-2.5">
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Create</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => navigate('/contacts?new=1')}>New contact</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/companies?new=1')}>New company</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/leads?new=1')}>New lead</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/pipeline?new=1')}>New deal</DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/tasks?new=1')}>
              <CheckSquare className="h-4 w-4" /> New task
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => navigate('/activities?new=1')}>Log activity</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button variant="ghost" size="icon-sm" onClick={cycleTheme} aria-label={`Theme: ${theme}`} title={`Theme: ${theme}`}>
          {resolvedTheme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="ml-1 flex items-center gap-2 rounded-full p-0.5 pr-1 transition-colors hover:bg-muted" aria-label="Account menu">
              <Avatar className="h-7 w-7">
                <AvatarFallback>{initials(user?.name)}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <div className="px-2 py-1.5">
              <p className="text-[13px] font-semibold">{user?.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <UserIcon className="h-4 w-4" /> Profile
            </DropdownMenuItem>
            {isManager && (
              <DropdownMenuItem onClick={() => navigate('/team')}>
                <Settings className="h-4 w-4" /> Team & access
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => navigate('/settings')}>
              <Settings className="h-4 w-4" /> Preferences
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void logout()} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
