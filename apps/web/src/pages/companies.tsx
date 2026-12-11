import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Globe, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Company } from '@/types';
import { companiesService } from '@/services/companies.service';
import { useDebounced, useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatNumber } from '@/lib/format';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { CompanyFormDialog } from '@/forms/company-form';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function CompaniesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users, industries } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [industry, setIndustry] = useState('ALL');
  const [ownerId, setOwnerId] = useState(isManager ? 'ALL' : '');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [deleting, setDeleting] = useState<Company | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, industry, ownerId, pageSize]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page, pageSize, search: debouncedSearch, industry, ownerId, sort, order };
  const query = useQuery({ queryKey: queryKeys.companies(params), queryFn: () => companiesService.list(params) });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => companiesService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Company deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns = useMemo<DataTableColumn<Company>[]>(
    () => [
      {
        key: 'name',
        header: 'Company',
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Building2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium">{row.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{row.industry ?? 'Industry not set'}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'website',
        header: 'Website',
        cell: (row) =>
          row.website ? (
            <a
              href={row.website.startsWith('http') ? row.website : `https://${row.website}`}
              target="_blank"
              rel="noreferrer"
              onClick={(event) => event.stopPropagation()}
              className="inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-primary"
            >
              <Globe className="h-3 w-3" /> {row.website.replace(/^https?:\/\//, '')}
            </a>
          ) : (
            <span className="text-[13px] text-muted-foreground">—</span>
          ),
      },
      { key: 'contacts', header: 'Contacts', cell: (row) => <span className="text-[13px] tabular-nums">{formatNumber(row._count?.contacts ?? 0)}</span> },
      { key: 'deals', header: 'Deals', cell: (row) => <span className="text-[13px] tabular-nums">{formatNumber(row._count?.deals ?? 0)}</span> },
      {
        key: 'annualRevenue',
        header: 'Annual revenue',
        sortable: true,
        cell: (row) => <span className="text-[13px] tabular-nums text-muted-foreground">{row.annualRevenue ? formatCurrency(row.annualRevenue, { compact: true }) : '—'}</span>,
      },
      ...(isManager
        ? [{ key: 'owner', header: 'Owner', cell: (row: Company) => <span className="text-[13px] text-muted-foreground">{row.owner?.name ?? 'Unassigned'}</span> } satisfies DataTableColumn<Company>]
        : []),
      {
        key: 'actions',
        header: '',
        className: 'w-10 text-right',
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(event) => event.stopPropagation()}>
              <Button variant="ghost" size="icon-sm" aria-label="Company actions">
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
        title="Companies"
        description="Accounts with their contacts, deals and revenue in one view."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New company
          </Button>
        }
      />

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search companies…" className="w-full sm:w-[300px]" />
        <FilterSelect value={industry} onChange={setIndustry} placeholder="All industries" options={industries.map((value) => ({ value, label: value }))} />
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
        onRowClick={(row) => navigate(`/companies/${row.id}`)}
        emptyTitle="No companies found"
        emptyDescription="Add an account to group contacts and deals."
        emptyAction={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New company
          </Button>
        }
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination meta={query.data.meta} onPageChange={setPage} onPageSizeChange={(size) => setPageSize(size)} />
        </div>
      )}

      <CompanyFormDialog open={formOpen} onOpenChange={setFormOpen} company={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete company?"
        description={`${deleting?.name ?? 'This company'} will be removed. Linked contacts and deals stay but lose the company link.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete company"
      />
    </div>
  );
}
