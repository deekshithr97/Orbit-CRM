import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, GripVertical, MoreHorizontal, Pencil, Plus, Trash2, TrendingUp, Trophy, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import type { Deal, DealStage, PipelineData } from '@/types';
import { dealsService } from '@/services/deals.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { humanize, cn } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { StatCard } from '@/components/shared/stat-card';
import { FilterBar, FilterSelect, SearchInput } from '@/components/shared/filters';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { DealFormDialog } from '@/forms/deal-form';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const STAGES: Array<{ key: DealStage; label: string; tone: string }> = [
  { key: 'QUALIFICATION', label: 'Qualification', tone: 'bg-slate-400' },
  { key: 'PROPOSAL', label: 'Proposal', tone: 'bg-primary' },
  { key: 'NEGOTIATION', label: 'Negotiation', tone: 'bg-warning' },
  { key: 'WON', label: 'Won', tone: 'bg-success' },
  { key: 'LOST', label: 'Lost', tone: 'bg-destructive' },
];

export function PipelinePage() {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [ownerId, setOwnerId] = useState('ALL');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<DealStage | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [defaultStage, setDefaultStage] = useState<DealStage>('QUALIFICATION');
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [lostDeal, setLostDeal] = useState<Deal | null>(null);
  const [lostReason, setLostReason] = useState('');

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      setEditing(null);
      setDefaultStage('QUALIFICATION');
      setFormOpen(true);
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const query = useQuery({ queryKey: queryKeys.pipeline, queryFn: () => dealsService.pipeline() });

  const stageMutation = useMutation({
    mutationFn: ({ deal, stage, reason }: { deal: Deal; stage: DealStage; reason?: string }) => dealsService.changeStage(deal.id, stage, reason),
    onMutate: async ({ deal, stage }) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.pipeline });
      const previous = queryClient.getQueryData<PipelineData>(queryKeys.pipeline);
      if (previous) {
        queryClient.setQueryData<PipelineData>(queryKeys.pipeline, {
          ...previous,
          stages: previous.stages.map((column) => ({
            ...column,
            deals: column.stage === deal.stage ? column.deals.filter((item) => item.id !== deal.id) : column.stage === stage ? [{ ...deal, stage }, ...column.deals] : column.deals,
          })),
        });
      }
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(queryKeys.pipeline, context.previous);
      toast.error(errorMessage(error));
    },
    onSuccess: () => {
      toast.success('Deal stage updated');
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pipeline });
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => dealsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.pipeline });
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      toast.success('Deal deleted');
      setDeleting(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const data = query.data;

  const filteredStages = useMemo(() => {
    if (!data) return [];
    return data.stages.map((column) => ({
      ...column,
      deals: column.deals.filter((deal) => {
        const matchesSearch = !search || deal.title.toLowerCase().includes(search.toLowerCase()) || (deal.company?.name ?? '').toLowerCase().includes(search.toLowerCase());
        const matchesOwner = ownerId === 'ALL' || deal.ownerId === ownerId;
        return matchesSearch && matchesOwner;
      }),
    }));
  }, [data, search, ownerId]);

  const drop = (stage: DealStage, id: string | null) => {
    setDragOver(null);
    if (!id) return;
    const deal = data?.stages.flatMap((column) => column.deals).find((item) => item.id === id);
    setDragId(null);
    if (!deal || deal.stage === stage) return;
    if (stage === 'LOST') {
      setLostDeal(deal);
      setLostReason('');
      return;
    }
    stageMutation.mutate({ deal, stage });
  };

  if (query.isLoading) return <LoadingState label="Loading pipeline" />;
  if (query.isError || !data) {
    return (
      <Card>
        <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  return (
    <div>
      <PageHeader
        title="Sales pipeline"
        description="Drag deals between stages. Windows and totals update from the database."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDefaultStage('QUALIFICATION');
              setFormOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> New deal
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Open pipeline" value={formatCurrency(data.summary.openPipelineValue, { compact: true })} icon={Wallet} hint={`${data.summary.openDeals} open deals`} />
        <StatCard label="Won revenue" value={formatCurrency(data.summary.wonRevenue, { compact: true })} icon={Trophy} accent="success" hint={`${data.summary.wonDeals} deals won`} />
        <StatCard label="Win rate" value={`${data.summary.winRate}%`} icon={TrendingUp} accent="success" hint={`${data.summary.lostDeals} deals lost`} />
        <StatCard label="Average deal" value={formatCurrency(data.summary.averageDealValue, { compact: true })} icon={CalendarDays} accent="neutral" hint={`${data.summary.totalDeals} deals total`} />
      </div>

      <FilterBar className="mb-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Search deals or companies…" className="w-full sm:w-[300px]" />
        {isManager && (
          <FilterSelect value={ownerId} onChange={setOwnerId} placeholder="All owners" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
        <span className="text-[11px] text-muted-foreground">Drag a card to move it. Dropping into Lost asks for a reason.</span>
      </FilterBar>

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const column = filteredStages.find((item) => item.stage === stage.key);
          return (
            <div
              key={stage.key}
              onDragOver={(event) => {
                event.preventDefault();
                setDragOver(stage.key);
              }}
              onDragLeave={() => setDragOver((current) => (current === stage.key ? null : current))}
              onDrop={(event) => {
                drop(stage.key, dragId ?? event.dataTransfer.getData('text/plain'));
              }}
              data-stage={stage.key}
              className={cn(
                'flex w-[252px] flex-1 shrink-0 flex-col rounded-xl border border-border bg-muted/30 transition-colors lg:min-w-[210px] max-w-[320px]',
                dragOver === stage.key && 'border-primary/40 bg-primary/[0.04]',
              )}
            >
              <div className="flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className={cn('h-2 w-2 rounded-full', stage.tone)} />
                  <span className="text-[12.5px] font-semibold">{stage.label}</span>
                  <Badge variant="muted" className="px-1.5 py-0">
                    {column?.deals.length ?? 0}
                  </Badge>
                </div>
                <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                  {formatCurrency(column?.deals.reduce((sum, deal) => sum + deal.value, 0) ?? 0, { compact: true })}
                </span>
              </div>

              <div className="flex-1 space-y-2 px-2 pb-3">
                {column?.deals.length === 0 && (
                  <div className="flex h-20 items-center justify-center rounded-lg border border-dashed border-border text-[11px] text-muted-foreground">
                    Drop deals here
                  </div>
                )}
                {column?.deals.map((deal) => (
                  <div
                    key={deal.id}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', deal.id);
                      event.dataTransfer.effectAllowed = 'move';
                      setDragId(deal.id);
                    }}
                    data-deal-card="true"
                    data-title={deal.title}
                    data-deal-id={deal.id}
                    onDragEnd={() => setDragId(null)}
                    className={cn(
                      'group cursor-grab rounded-lg border border-border bg-card p-3 shadow-card transition-all hover:border-primary/30 hover:shadow-raised active:cursor-grabbing',
                      dragId === deal.id && 'opacity-50',
                    )}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <p className="line-clamp-2 text-[12.5px] font-medium leading-snug">{deal.title}</p>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" className="h-6 w-6 shrink-0 opacity-0 group-hover:opacity-100" aria-label="Deal actions">
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setEditing(deal);
                              setFormOpen(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleting(deal)}>
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <p className="mt-1.5 text-[13px] font-semibold tabular-nums">{formatCurrency(deal.value)}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{deal.company?.name ?? deal.contact ? `${deal.contact?.firstName ?? ''} ${deal.contact?.lastName ?? ''}`.trim() : 'No account'}</p>
                    <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/70 pt-2 text-[10.5px] text-muted-foreground">
                      <span className="truncate">{deal.owner?.name ?? 'Unassigned'}</span>
                      <span className="flex shrink-0 items-center gap-1">
                        <CalendarDays className="h-3 w-3" />
                        {deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '—'}
                      </span>
                    </div>
                    {deal.stage === 'LOST' && deal.lostReason && (
                      <p className="mt-1.5 rounded bg-destructive/5 px-1.5 py-1 text-[10.5px] text-destructive">{deal.lostReason}</p>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setDefaultStage(stage.key);
                    setFormOpen(true);
                  }}
                  className="flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-border py-1.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <Plus className="h-3 w-3" /> Add deal
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <GripVertical className="h-3 w-3" /> Only won deals count as realised revenue in dashboards and reports.
      </p>

      <DealFormDialog open={formOpen} onOpenChange={setFormOpen} deal={editing} defaultStage={defaultStage} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete deal?"
        description={`${deleting?.title ?? 'This deal'} will be removed from the pipeline.`}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete deal"
      />

      <Dialog open={!!lostDeal} onOpenChange={(open) => !open && setLostDeal(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark deal as lost</DialogTitle>
            <DialogDescription>Record why this deal did not close. This helps future reporting.</DialogDescription>
          </DialogHeader>
          <Input value={lostReason} onChange={(event) => setLostReason(event.target.value)} placeholder="Budget deferred, chose competitor…" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setLostDeal(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!lostReason.trim() || stageMutation.isPending}
              onClick={() => {
                if (!lostDeal) return;
                stageMutation.mutate({ deal: lostDeal, stage: 'LOST', reason: lostReason.trim() });
                setLostDeal(null);
              }}
            >
              Mark lost
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export type { Deal, PipelineData, DealStage };
export { humanize };
