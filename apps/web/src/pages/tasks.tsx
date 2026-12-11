import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CalendarCheck, CheckCircle2, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Task } from '@/types';
import { tasksService } from '@/services/tasks.service';
import { useDebounced, useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { PriorityBadge, StatusBadge } from '@/components/shared/badges';
import { TaskFormDialog } from '@/forms/task-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function TasksPage() {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [assigneeId, setAssigneeId] = useState('ALL');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sort, setSort] = useState('dueDate');
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, priority, assigneeId, overdueOnly, pageSize]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = {
    page,
    pageSize,
    search: debouncedSearch,
    status,
    priority,
    assigneeId,
    overdue: overdueOnly ? 'true' : undefined,
    sort,
    order,
  };

  const query = useQuery({ queryKey: queryKeys.tasks(params), queryFn: () => tasksService.list(params) });
  const statsQuery = useQuery({ queryKey: queryKeys.taskStats, queryFn: () => tasksService.stats() });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['tasks'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
  };

  const statusMutation = useMutation({
    mutationFn: ({ id, status: next }: { id: string; status: string }) => tasksService.setStatus(id, next),
    onSuccess: (task) => {
      invalidate();
      toast.success(task.status === 'COMPLETED' ? 'Task completed' : 'Task updated');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => tasksService.remove(id),
    onSuccess: () => {
      invalidate();
      toast.success('Task deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns = useMemo<DataTableColumn<Task>[]>(
    () => [
      {
        key: 'done',
        header: '',
        className: 'w-8',
        cell: (row) => (
          <Checkbox
            checked={row.status === 'COMPLETED'}
            onCheckedChange={(checked) => statusMutation.mutate({ id: row.id, status: checked ? 'COMPLETED' : 'TODO' })}
            aria-label={`Mark ${row.title} complete`}
          />
        ),
      },
      {
        key: 'title',
        header: 'Task',
        sortable: true,
        cell: (row) => (
          <div className="min-w-0">
            <p className={cn('truncate text-[13px] font-medium', row.status === 'COMPLETED' && 'text-muted-foreground line-through')}>{row.title}</p>
            <p className="truncate text-[11px] text-muted-foreground">
              {row.deal?.title ?? (row.contact ? `${row.contact.firstName} ${row.contact.lastName}` : row.lead ? `${row.lead.firstName} ${row.lead.lastName}` : 'No linked record')}
            </p>
          </div>
        ),
      },
      { key: 'priority', header: 'Priority', cell: (row) => <PriorityBadge priority={row.priority} /> },
      { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
      {
        key: 'dueDate',
        header: 'Due',
        sortable: true,
        cell: (row) => {
          const overdue = row.dueDate && row.status !== 'COMPLETED' && new Date(row.dueDate).getTime() < Date.now();
          return <span className={cn('text-[13px]', overdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>{row.dueDate ? formatDate(row.dueDate) : '—'}</span>;
        },
      },
      { key: 'assignee', header: 'Assignee', cell: (row) => <span className="text-[13px] text-muted-foreground">{row.assignee?.name ?? '—'}</span> },
      {
        key: 'actions',
        header: '',
        className: 'w-10 text-right',
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Task actions">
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
              {row.status !== 'COMPLETED' && (
                <DropdownMenuItem onClick={() => statusMutation.mutate({ id: row.id, status: 'COMPLETED' })}>
                  <CheckCircle2 className="h-4 w-4" /> Mark complete
                </DropdownMenuItem>
              )}
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleting(row)}>
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const stats = statsQuery.data;

  return (
    <div>
      <PageHeader
        title="Tasks & follow-ups"
        description="Keep every promise your team makes. Overdue work is highlighted."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New task
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-medium text-muted-foreground">Pending</p>
          <p className="metric-value mt-1">{stats?.pending ?? '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <AlertCircle className="h-3 w-3 text-destructive" /> Overdue
          </p>
          <p className="metric-value mt-1 text-destructive">{stats?.overdue ?? '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <CalendarCheck className="h-3 w-3" /> Due today
          </p>
          <p className="metric-value mt-1">{stats?.dueToday ?? '—'}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <CheckCircle2 className="h-3 w-3 text-success" /> Completed
          </p>
          <p className="metric-value mt-1 text-success">{stats?.completed ?? '—'}</p>
        </Card>
      </div>

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search tasks…" className="w-full sm:w-[280px]" />
        <FilterSelect
          value={status}
          onChange={setStatus}
          placeholder="All statuses"
          options={[
            { value: 'TODO', label: 'To do' },
            { value: 'IN_PROGRESS', label: 'In progress' },
            { value: 'COMPLETED', label: 'Completed' },
          ]}
        />
        <FilterSelect
          value={priority}
          onChange={setPriority}
          placeholder="All priorities"
          options={[
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'URGENT', label: 'Urgent' },
          ]}
        />
        {isManager && (
          <FilterSelect value={assigneeId} onChange={setAssigneeId} placeholder="All assignees" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
        <Button variant={overdueOnly ? 'default' : 'outline'} size="sm" className="h-9" onClick={() => setOverdueOnly((value) => !value)}>
          <AlertCircle className="h-3.5 w-3.5" /> Overdue only
        </Button>
      </FilterBar>

      <DataTable
        columns={columns}
        rows={query.data?.data}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        sort={sort}
        order={order}
        onSortChange={(key) => {
          if (key === sort) setOrder(order === 'asc' ? 'desc' : 'asc');
          else {
            setSort(key);
            setOrder('asc');
          }
        }}
        emptyTitle="No tasks found"
        emptyDescription={overdueOnly ? 'Nothing is overdue. Great.' : 'Create a task to track your next follow-up.'}
        emptyAction={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New task
          </Button>
        }
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination meta={query.data.meta} onPageChange={setPage} onPageSizeChange={(size) => setPageSize(size)} />
        </div>
      )}

      <TaskFormDialog open={formOpen} onOpenChange={setFormOpen} task={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete task?"
        description={`${deleting?.title ?? 'This task'} will be removed.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete task"
      />
    </div>
  );
}
