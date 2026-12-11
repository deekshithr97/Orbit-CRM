import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Pencil, Plus, ShieldCheck, UserX } from 'lucide-react';
import { toast } from 'sonner';
import type { User } from '@/types';
import { usersService } from '@/services/users.service';
import { useDebounced } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { initials } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { UserFormDialog } from '@/forms/user-form';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const ROLE_LABEL: Record<string, string> = {
  ADMIN: 'Administrator',
  SALES_MANAGER: 'Sales manager',
  SALES_REP: 'Sales representative',
};

const ROLE_VARIANT: Record<string, 'default' | 'warning' | 'muted'> = {
  ADMIN: 'default',
  SALES_MANAGER: 'warning',
  SALES_REP: 'muted',
};

export function TeamPage() {
  const queryClient = useQueryClient();
  const { canManageUsers, user: currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [role, setRole] = useState('ALL');
  const [isActive, setIsActive] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deactivating, setDeactivating] = useState<User | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, role, isActive, pageSize]);

  const params = { page, pageSize, search: debouncedSearch, role, isActive, sort: 'createdAt', order: 'asc' as const };
  const query = useQuery({ queryKey: queryKeys.users(params), queryFn: () => usersService.list(params) });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => usersService.deactivate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      toast.success('Account deactivated');
      setDeactivating(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns: DataTableColumn<User>[] = [
    {
      key: 'name',
      header: 'Employee',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="h-7 w-7">
            <AvatarFallback>{initials(row.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', cell: (row) => <Badge variant={ROLE_VARIANT[row.role]}>{ROLE_LABEL[row.role]}</Badge> },
    { key: 'jobTitle', header: 'Title', cell: (row) => <span className="text-[13px] text-muted-foreground">{row.jobTitle ?? '—'}</span> },
    {
      key: 'records',
      header: 'Records',
      cell: (row) => (
        <span className="text-[12px] text-muted-foreground">
          {row._count?.contacts ?? 0} contacts · {row._count?.deals ?? 0} deals
        </span>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      cell: (row) => (
        <Badge variant={row.isActive ? 'success' : 'destructive'}>{row.isActive ? 'Active' : 'Deactivated'}</Badge>
      ),
    },
    { key: 'createdAt', header: 'Joined', cell: (row) => <span className="text-[13px] text-muted-foreground">{row.createdAt ? formatDate(row.createdAt) : '—'}</span> },
    ...(canManageUsers
      ? [
          {
            key: 'actions',
            header: '',
            className: 'w-10 text-right',
            cell: (row: User) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="Employee actions">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      setEditing(row);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" /> Edit
                  </DropdownMenuItem>
                  {row.isActive && row.id !== currentUser?.id && (
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeactivating(row)}>
                      <UserX className="h-4 w-4" /> Deactivate
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ),
          } satisfies DataTableColumn<User>,
        ]
      : []),
  ];

  return (
    <div>
      <PageHeader
        title="Team & access"
        description="Administrators manage accounts. Sales managers see the whole team."
        actions={
          canManageUsers ? (
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus className="h-4 w-4" /> Add employee
            </Button>
          ) : undefined
        }
      />

      <div className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-[11.5px] text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-primary" />
        Representatives only see records assigned to them. Managers and administrators see the full workspace.
      </div>

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search team…" className="w-full sm:w-[280px]" />
        <FilterSelect
          value={role}
          onChange={setRole}
          placeholder="All roles"
          options={[
            { value: 'ADMIN', label: 'Administrator' },
            { value: 'SALES_MANAGER', label: 'Sales manager' },
            { value: 'SALES_REP', label: 'Sales representative' },
          ]}
        />
        <FilterSelect
          value={isActive}
          onChange={setIsActive}
          placeholder="All statuses"
          options={[
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Deactivated' },
          ]}
        />
      </FilterBar>

      <DataTable
        columns={columns}
        rows={query.data?.data}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle="No employees found"
        emptyDescription="Invite your first team member."
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination meta={query.data.meta} onPageChange={setPage} onPageSizeChange={(size) => setPageSize(size)} />
        </div>
      )}

      <UserFormDialog open={formOpen} onOpenChange={setFormOpen} userRecord={editing} />
      <ConfirmDialog
        open={!!deactivating}
        onOpenChange={(open) => !open && setDeactivating(null)}
        title="Deactivate account?"
        description={`${deactivating?.name ?? 'This employee'} will no longer be able to sign in. Their records stay intact.`}
        confirmLabel="Deactivate"
        onConfirm={() => deactivating && deactivateMutation.mutate(deactivating.id)}
        isPending={deactivateMutation.isPending}
      />
    </div>
  );
}
