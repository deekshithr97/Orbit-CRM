import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft, MoreHorizontal, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Lead } from '@/types';
import { leadsService } from '@/services/leads.service';
import { useDebounced, useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { humanize } from '@/lib/utils';
import { fullName } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { StatusBadge } from '@/components/shared/badges';
import { LeadFormDialog } from '@/forms/lead-form';
import { ConvertLeadDialog } from '@/forms/convert-lead-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function LeadsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState('ALL');
  const [source, setSource] = useState('ALL');
  const [ownerId, setOwnerId] = useState(isManager ? 'ALL' : '');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);
  const [converting, setConverting] = useState<Lead | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, source, ownerId, pageSize]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page, pageSize, search: debouncedSearch, status, source, ownerId, sort, order };
  const query = useQuery({ queryKey: queryKeys.leads(params), queryFn: () => leadsService.list(params) });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => leadsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Lead deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns = useMemo<DataTableColumn<Lead>[]>(
    () => [
      {
        key: 'name',
        header: 'Lead',
        sortable: true,
        cell: (row) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{fullName(row)}</p>
            <p className="truncate text-[11px] text-muted-foreground">{row.companyName ?? row.email}</p>
          </div>
        ),
      },
      { key: 'source', header: 'Source', cell: (row) => <span className="text-[13px] text-muted-foreground">{humanize(row.source)}</span> },
      { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
      {
        key: 'value',
        header: 'Value',
        sortable: true,
        cell: (row) => <span className="text-[13px] font-medium tabular-nums">{formatCurrency(row.value)}</span>,
      },
      ...(isManager
        ? [{ key: 'owner', header: 'Owner', cell: (row: Lead) => <span className="text-[13px] text-muted-foreground">{row.owner?.name ?? 'Unassigned'}</span> } satisfies DataTableColumn<Lead>]
        : []),
      { key: 'createdAt', header: 'Created', sortable: true, cell: (row) => <span className="text-[13px] text-muted-foreground">{formatDate(row.createdAt)}</span> },
      {
        key: 'actions',
        header: '',
        className: 'w-10 text-right',
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(event) => event.stopPropagation()}>
              <Button variant="ghost" size="icon-sm" aria-label="Lead actions">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(event) => {
                  event.stopPropagation();
                  setEditing(row);
                  setFormOpen(true);
                }}
              >
                <Pencil className="h-4 w-4" /> Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={!!row.convertedContactId || row.status === 'UNQUALIFIED'}
                onClick={(event) => {
                  event.stopPropagation();
                  setConverting(row);
                }}
              >
                <ArrowRightLeft className="h-4 w-4" /> Convert
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={(event) => {
                  event.stopPropagation();
                  setDeleting(row);
                }}
              >
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [isManager],
  );

  return (
    <div>
      <PageHeader
        title="Leads"
        description="Capture interest, qualify it, then convert into contacts and deals."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New lead
          </Button>
        }
      />

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search leads…" className="w-full sm:w-[300px]" />
        <FilterSelect
          value={status}
          onChange={setStatus}
          placeholder="All statuses"
          options={[
            { value: 'NEW', label: 'New' },
            { value: 'CONTACTED', label: 'Contacted' },
            { value: 'QUALIFIED', label: 'Qualified' },
            { value: 'UNQUALIFIED', label: 'Unqualified' },
          ]}
        />
        <FilterSelect
          value={source}
          onChange={setSource}
          placeholder="All sources"
          options={['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL', 'EVENT', 'PARTNER', 'OTHER'].map((value) => ({
            value,
            label: humanize(value),
          }))}
        />
        {isManager && (
          <FilterSelect value={ownerId} onChange={setOwnerId} placeholder="All owners" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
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
        onRowClick={(row) => navigate(`/leads/${row.id}`)}
        emptyTitle="No leads yet"
        emptyDescription="Create a lead to start qualification."
        emptyAction={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New lead
          </Button>
        }
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination meta={query.data.meta} onPageChange={setPage} onPageSizeChange={(size) => setPageSize(size)} />
        </div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Target className="h-3 w-3" /> Conversion creates the contact and deal in a single database transaction.
      </p>

      <LeadFormDialog open={formOpen} onOpenChange={setFormOpen} lead={editing} />
      <ConvertLeadDialog open={!!converting} onOpenChange={(open) => !open && setConverting(null)} lead={converting} onConverted={(contactId) => navigate(`/contacts/${contactId}`)} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete lead?"
        description={`${deleting ? fullName(deleting) : 'This lead'} and its notes will be removed.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete lead"
      />
    </div>
  );
}
