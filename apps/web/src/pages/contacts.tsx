import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { Contact } from '@/types';
import { contactsService } from '@/services/contacts.service';
import { useDebounced, useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { fullName } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { Pagination } from '@/components/shared/pagination';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { StatusBadge } from '@/components/shared/badges';
import { ContactFormDialog } from '@/forms/contact-form';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/utils';

export function ContactsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users, companies } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);
  const [status, setStatus] = useState('ALL');
  const [ownerId, setOwnerId] = useState(isManager ? 'ALL' : '');
  const [companyId, setCompanyId] = useState('ALL');
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, status, ownerId, companyId, pageSize]);

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const params = { page, pageSize, search: debouncedSearch, status, ownerId, companyId: companyId === 'ALL' ? undefined : companyId, sort, order };

  const query = useQuery({
    queryKey: queryKeys.contacts(params),
    queryFn: () => contactsService.list(params),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => contactsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Contact deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const columns = useMemo<DataTableColumn<Contact>[]>(() => {
    const base: DataTableColumn<Contact>[] = [
      {
        key: 'name',
        header: 'Contact',
        sortable: true,
        cell: (row) => (
          <div className="flex items-center gap-2.5">
            <Avatar className="h-7 w-7">
              <AvatarFallback>{initials(`${row.firstName} ${row.lastName}`)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-foreground">{fullName(row)}</p>
              <p className="truncate text-[11px] text-muted-foreground">{row.email}</p>
            </div>
          </div>
        ),
      },
      {
        key: 'company',
        header: 'Company',
        cell: (row) =>
          row.company ? (
            <Link
              to={`/companies/${row.company.id}`}
              onClick={(event) => event.stopPropagation()}
              className="text-[13px] text-foreground hover:text-primary hover:underline"
            >
              {row.company.name}
            </Link>
          ) : (
            <span className="text-[13px] text-muted-foreground">—</span>
          ),
      },
      { key: 'jobTitle', header: 'Job title', cell: (row) => <span className="text-[13px] text-muted-foreground">{row.jobTitle ?? '—'}</span> },
      { key: 'status', header: 'Status', cell: (row) => <StatusBadge status={row.status} /> },
      ...(isManager
        ? [
            {
              key: 'owner',
              header: 'Owner',
              cell: (row: Contact) => <span className="text-[13px] text-muted-foreground">{row.owner?.name ?? 'Unassigned'}</span>,
            } satisfies DataTableColumn<Contact>,
          ]
        : []),
      {
        key: 'createdAt',
        header: 'Added',
        sortable: true,
        cell: (row) => <span className="text-[13px] text-muted-foreground">{formatDate(row.createdAt)}</span>,
      },
      {
        key: 'actions',
        header: '',
        className: 'w-10 text-right',
        cell: (row) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(event) => event.stopPropagation()}>
              <Button variant="ghost" size="icon-sm" aria-label="Contact actions">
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
    ];
    return base;
  }, [isManager]);

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="Every person your team works with, connected to their company and history."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New contact
          </Button>
        }
      />

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name, email, company…" className="w-full sm:w-[300px]" />
        <FilterSelect
          value={status}
          onChange={setStatus}
          placeholder="All statuses"
          options={[
            { value: 'ACTIVE', label: 'Active' },
            { value: 'PROSPECT', label: 'Prospect' },
            { value: 'INACTIVE', label: 'Inactive' },
          ]}
        />
        <FilterSelect
          value={companyId}
          onChange={setCompanyId}
          placeholder="All companies"
          options={companies.map((company) => ({ value: company.id, label: company.name }))}
        />
        {isManager && (
          <FilterSelect
            value={ownerId}
            onChange={setOwnerId}
            placeholder="All owners"
            options={users.map((user) => ({ value: user.id, label: user.name }))}
          />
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
        onRowClick={(row) => navigate(`/contacts/${row.id}`)}
        emptyTitle="No contacts found"
        emptyDescription={debouncedSearch ? 'Try a different search or clear the filters.' : 'Add your first contact to get started.'}
        emptyAction={
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New contact
          </Button>
        }
        rowKey={(row) => row.id}
      />

      {query.data && query.data.data.length > 0 && (
        <div className="mt-3 surface">
          <Pagination
            meta={query.data.meta}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        </div>
      )}

      <ContactFormDialog open={formOpen} onOpenChange={setFormOpen} contact={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete contact?"
        description={`${deleting ? fullName(deleting) : 'This contact'} will be removed. Linked deals stay, but lose the contact link.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete contact"
      />

      {!query.isLoading && query.data?.meta.total === 0 && !debouncedSearch && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <Users className="h-3 w-3" /> Contacts you own appear here for sales representatives.
        </p>
      )}
    </div>
  );
}
