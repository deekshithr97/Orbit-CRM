import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Mail, MessageSquare, MoreHorizontal, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Activity } from '@/types';
import { activitiesService } from '@/services/activities.service';
import { useDebounced, useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { humanize } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ActivityFormDialog } from '@/forms/activity-form';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const TYPE_ICON = { CALL: Phone, EMAIL: Mail, MEETING: Calendar, NOTE: MessageSquare } as const;
const TYPE_TONE = {
  CALL: 'bg-primary/10 text-primary',
  EMAIL: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  MEETING: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
  NOTE: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
} as const;

export function ActivitiesPage() {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [type, setType] = useState('ALL');
  const [userId, setUserId] = useState('ALL');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, type, userId, pageSize]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page, pageSize, search: debouncedSearch, type, userId, sort: 'occurredAt', order: 'desc' as const };
  const query = useQuery({ queryKey: queryKeys.activities(params), queryFn: () => activitiesService.list(params) });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => activitiesService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Activity deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns = useMemo<DataTableColumn<Activity>[]>(
    () => [
      {
        key: 'type',
        header: 'Type',
        cell: (row) => {
          const Icon = TYPE_ICON[row.type];
          return (
            <span className="flex items-center gap-2">
              <span className={cn('flex h-6 w-6 items-center justify-center rounded-md', TYPE_TONE[row.type])}>
                <Icon className="h-3 w-3" />
              </span>
              <Badge variant="outline">{humanize(row.type)}</Badge>
            </span>
          );
        },
      },
      {
        key: 'subject',
        header: 'Subject',
        sortable: true,
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.subject}</p>
            {row.description && <p className="truncate text-[11px] text-muted-foreground">{row.description}</p>}
          </div>
        ),
      },
      {
        key: 'related',
        header: 'Related to',
        cell: (row) => (
          <span className="text-[12.5px] text-muted-foreground">
            {row.deal?.title ?? row.company?.name ?? (row.contact ? `${row.contact.firstName} ${row.contact.lastName}` : row.lead ? `${row.lead.firstName} ${row.lead.lastName}` : '—')}
          </span>
        ),
      },
      { key: 'user', header: 'Employee', cell: (row) => <span className="text-[12.5px] text-muted-foreground">{row.user?.name ?? '—'}</span> },
      { key: 'occurredAt', header: 'When', sortable: true, cell: (row) => <span className="text-[12.5px] text-muted-foreground">{formatDateTime(row.occurredAt)}</span> },
      {
        key: 'actions',
        header: '',
        className: 'w-10 text-right',
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Activity actions">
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
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleting(row)}>
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );

  return (
    <div>
      <PageHeader
        title="Activities"
        description="Every call, email and meeting your team has recorded."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Log activity
          </Button>
        }
      />

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search subject or notes…" className="w-full sm:w-[300px]" />
        <FilterSelect
          value={type}
          onChange={setType}
          placeholder="All types"
          options={[
            { value: 'CALL', label: 'Call' },
            { value: 'EMAIL', label: 'Email' },
            { value: 'MEETING', label: 'Meeting' },
            { value: 'NOTE', label: 'Note' },
          ]}
        />
        {isManager && <FilterSelect value={userId} onChange={setUserId} placeholder="All employees" options={users.map((user) => ({ value: user.id, label: user.name }))} />}
      </FilterBar>

      <DataTable
        columns={columns}
        rows={query.data?.data}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle="No activities yet"
        emptyDescription="Log your first call or email to build the timeline."
        emptyAction={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Log activity
          </Button>
        }
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination meta={query.data.meta} onPageChange={setPage} onPageSizeChange={(size) => setPageSize(size)} />
        </div>
      )}

      <ActivityFormDialog open={formOpen} onOpenChange={setFormOpen} activity={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete activity?"
        description={`"${deleting?.subject ?? 'This activity'}" will be removed from the history.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete activity"
      />
    </div>
  );
}
