export type Role = 'ADMIN' | 'SALES_MANAGER' | 'SALES_REP';
export type ContactStatus = 'ACTIVE' | 'PROSPECT' | 'INACTIVE';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'UNQUALIFIED';
export type LeadSource = 'WEBSITE' | 'REFERRAL' | 'COLD_CALL' | 'EMAIL_CAMPAIGN' | 'SOCIAL' | 'EVENT' | 'PARTNER' | 'OTHER';
export type DealStage = 'QUALIFICATION' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type ActivityType = 'CALL' | 'EMAIL' | 'MEETING' | 'NOTE';
export type Theme = 'light' | 'dark' | 'system';

export interface UserSummary {
  id: string;
  name: string;
  email?: string;
  role: Role;
  jobTitle?: string | null;
  isActive?: boolean;
  theme?: Theme | null;
}

export interface User extends UserSummary {
  email: string;
  phone?: string | null;
  createdAt?: string;
  _count?: { contacts: number; deals: number; tasks: number; activities: number };
}

export interface Settings {
  id: string;
  companyName: string;
  companyEmail: string | null;
  companyPhone: string | null;
  companyAddress: string | null;
  website: string | null;
  currency: string;
  locale: string;
  timezone: string;
  dateFormat: string;
  updatedAt?: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string | null;
  website: string | null;
  phone: string | null;
  address: string | null;
  employeeCount: number | null;
  annualRevenue: number | null;
  description: string | null;
  ownerId: string | null;
  owner?: { id: string; name: string; email?: string } | null;
  createdAt: string;
  updatedAt?: string;
  _count?: { contacts: number; deals: number };
  contacts?: Contact[];
  deals?: Deal[];
  activities?: Activity[];
  notes?: Note[];
}

export interface Contact {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
  location: string | null;
  status: ContactStatus;
  companyId: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt?: string;
  company?: { id: string; name: string; industry?: string } | null;
  owner?: { id: string; name: string; email?: string } | null;
  deals?: Deal[];
  tasks?: Task[];
  activities?: Activity[];
  notes?: Note[];
  _count?: { deals: number; activities: number };
}

export interface Lead {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  companyName: string | null;
  jobTitle: string | null;
  source: LeadSource;
  status: LeadStatus;
  value: number;
  description: string | null;
  ownerId: string | null;
  convertedContactId: string | null;
  convertedDealId: string | null;
  convertedAt: string | null;
  createdAt: string;
  updatedAt?: string;
  owner?: { id: string; name: string } | null;
  convertedContact?: Contact | null;
  convertedDeal?: Deal | null;
  activities?: Activity[];
  notes?: Note[];
  tasks?: Task[];
}

export interface Deal {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  expectedCloseDate: string | null;
  closedAt: string | null;
  lostReason: string | null;
  contactId: string | null;
  companyId: string | null;
  ownerId: string | null;
  createdAt: string;
  updatedAt?: string;
  owner?: { id: string; name: string } | null;
  company?: { id: string; name: string } | null;
  contact?: { id: string; firstName: string; lastName: string } | null;
  activities?: Activity[];
  notes?: Note[];
  tasks?: Task[];
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  completedAt: string | null;
  assigneeId: string;
  contactId: string | null;
  leadId: string | null;
  dealId: string | null;
  createdAt: string;
  assignee?: { id: string; name: string; email?: string };
  contact?: { id: string; firstName: string; lastName: string } | null;
  lead?: { id: string; firstName: string; lastName: string } | null;
  deal?: { id: string; title: string; stage?: DealStage } | null;
}

export interface Activity {
  id: string;
  type: ActivityType;
  subject: string;
  description: string | null;
  occurredAt: string;
  userId: string;
  contactId: string | null;
  companyId: string | null;
  leadId: string | null;
  dealId: string | null;
  createdAt: string;
  user?: { id: string; name: string };
  contact?: { id: string; firstName: string; lastName: string } | null;
  company?: { id: string; name: string } | null;
  lead?: { id: string; firstName: string; lastName: string } | null;
  deal?: { id: string; title: string } | null;
}

export interface Note {
  id: string;
  body: string;
  authorId: string;
  contactId: string | null;
  companyId: string | null;
  leadId: string | null;
  dealId: string | null;
  createdAt: string;
  author?: { id: string; name: string };
}

export interface PaginatedMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginatedMeta;
}

export interface AuthPayload {
  user: User;
  settings: Settings;
}

export interface DashboardData {
  range: { from: string; to: string };
  metrics: {
    totalCustomers: number;
    totalContacts: number;
    totalLeads: number;
    openOpportunities: number;
    pipelineValue: number;
    wonRevenue: number;
    conversionRate: number;
    pendingTasks: number;
  };
  charts: {
    revenueOverTime: Array<{ month: string; key: string; revenue: number; deals: number }>;
    leadAcquisition: Array<{ month: string; key: string; leads: number; qualified: number }>;
    dealPerformance: Array<{ month: string; key: string; won: number; wonValue: number; lost: number; lostValue: number }>;
    pipelineBreakdown: Array<{ stage: DealStage; count: number; value: number }>;
    leadFunnel: Array<{ status: LeadStatus; count: number }>;
  };
  recentActivities: Activity[];
  upcomingTasks: Task[];
}

export interface ReportColumn {
  key: string;
  label: string;
  format?: 'currency' | 'number' | 'percent';
}

export interface ReportData {
  key: string;
  title: string;
  description: string;
  range: { from: string; to: string };
  metrics: Array<{ key: string; label: string; value: number; format: 'currency' | 'number' | 'percent' }>;
  chart: {
    type: 'line' | 'bar' | 'area' | 'pie';
    xKey: string;
    data: Array<Record<string, string | number>>;
    series: Array<{ key: string; label: string }>;
  };
  table: { columns: ReportColumn[]; rows: Array<Record<string, unknown>> };
}

export interface PipelineData {
  stages: Array<{ stage: DealStage; count: number; value: number; deals: Deal[] }>;
  summary: {
    openPipelineValue: number;
    openDeals: number;
    wonRevenue: number;
    wonDeals: number;
    lostDeals: number;
    winRate: number;
    averageDealValue: number;
    totalDeals: number;
  };
}

export interface TaskStats {
  pending: number;
  overdue: number;
  completed: number;
  dueToday: number;
}

export interface OptionsPayload {
  users: UserSummary[];
  companies: Array<{ id: string; name: string; industry?: string | null }>;
  contacts: Array<{ id: string; firstName: string; lastName: string; email: string; company?: { id: string; name: string } | null }>;
  leads: Array<{ id: string; firstName: string; lastName: string; companyName: string | null; status: LeadStatus }>;
  deals: Array<{ id: string; title: string; value: number; stage: DealStage }>;
  settings: Settings;
  industries: string[];
}
