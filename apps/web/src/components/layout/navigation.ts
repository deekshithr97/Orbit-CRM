import {
  Activity,
  Building2,
  CheckSquare,
  KanbanSquare,
  LayoutDashboard,
  Settings,
  Sparkles,
  Target,
  Users,
  UsersRound,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Role } from '@/types';

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  roles?: Role[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard },
      { label: 'Pipeline', to: '/pipeline', icon: KanbanSquare },
      { label: 'Contacts', to: '/contacts', icon: Users },
      { label: 'Companies', to: '/companies', icon: Building2 },
      { label: 'Leads', to: '/leads', icon: Target },
      { label: 'Tasks', to: '/tasks', icon: CheckSquare },
      { label: 'Activities', to: '/activities', icon: Activity },
    ],
  },
  {
    title: 'Insights',
    items: [{ label: 'Reports', to: '/reports', icon: Sparkles }],
  },
  {
    title: 'Administration',
    items: [
      { label: 'Team', to: '/team', icon: UsersRound, roles: ['ADMIN', 'SALES_MANAGER'] },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];
