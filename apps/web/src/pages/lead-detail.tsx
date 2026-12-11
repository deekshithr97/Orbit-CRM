import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRightLeft, CheckSquare, Mail, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Lead } from '@/types';
import { leadsService } from '@/services/leads.service';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { humanize } from '@/lib/utils';
import { fullName } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge, PriorityBadge } from '@/components/shared/badges';
import { ActivityTimeline } from '@/components/shared/activity-timeline';
import { NotesPanel } from '@/components/shared/notes-panel';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { LeadFormDialog } from '@/forms/lead-form';
import { ActivityFormDialog } from '@/forms/activity-form';
import { TaskFormDialog } from '@/forms/task-form';
import { ConvertLeadDialog } from '@/forms/convert-lead-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function LeadDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [convertOpen, setConvertOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({ queryKey: queryKeys.lead(id), queryFn: () => leadsService.get(id), enabled: !!id });
  const lead = query.data as Lead | undefined;

  const deleteMutation = useMutation({
    mutationFn: () => leadsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('Lead deleted');
      navigate('/leads');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (query.isLoading) return <LoadingState label="Loading lead" />;
  if (query.isError || !lead) {
    return (
      <Card>
        <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const isConverted = !!lead.convertedContactId;
  const canConvert = !isConverted && lead.status !== 'UNQUALIFIED';
  const invalidate = [['lead', id], ['leads'], ['dashboard']] as const;

  return (
    <div className="space-y-5">
      <Link to="/leads" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to leads
      </Link>

      <PageHeader
        title={fullName(lead)}
        description={[lead.companyName, humanize(lead.source)].filter(Boolean).join(' · ')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setActivityOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Log activity
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTaskOpen(true)}>
              <CheckSquare className="h-3.5 w-3.5" /> Add task
            </Button>
            {canConvert && (
              <Button size="sm" onClick={() => setConvertOpen(true)}>
                <ArrowRightLeft className="h-3.5 w-3.5" /> Convert lead
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </>
        }
      />

      {isConverted && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-success/25 bg-success/[0.06] p-4">
          <ArrowRightLeft className="h-4 w-4 text-success" />
          <p className="flex-1 text-[13px]">
            Converted on {formatDate(lead.convertedAt)}
            {lead.convertedDeal ? ` with deal "${lead.convertedDeal.title}".` : '.'}
          </p>
          <div className="flex gap-2">
            {lead.convertedContact && (
              <Button asChild size="sm" variant="outline">
                <Link to={`/contacts/${lead.convertedContact.id}`}>View contact</Link>
              </Button>
            )}
            <Button asChild size="sm" variant="outline">
              <Link to="/pipeline">View pipeline</Link>
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Status</p>
                  <div className="mt-1">
                    <StatusBadge status={lead.status} />
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Estimated value</p>
                  <p className="mt-1 font-display text-lg font-semibold">{formatCurrency(lead.value)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-muted-foreground">Source</p>
                  <p className="mt-1 text-[13px] font-medium">{humanize(lead.source)}</p>
                </div>
              </div>
              <div className="mt-4 grid gap-3 border-t border-border pt-4 text-[12px] sm:grid-cols-2">
                <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
                  <Mail className="h-3.5 w-3.5" /> {lead.email}
                </a>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> {lead.phone ?? '—'}
                </div>
              </div>
              {lead.description && <p className="mt-4 rounded-lg bg-muted/40 p-3 text-[12.5px] leading-relaxed text-muted-foreground">{lead.description}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <Tabs defaultValue="activity">
                <TabsList>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                  <TabsTrigger value="tasks">Tasks ({lead.tasks?.length ?? 0})</TabsTrigger>
                  <TabsTrigger value="notes">Notes ({lead.notes?.length ?? 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="activity">
                  <ActivityTimeline activities={lead.activities} />
                </TabsContent>

                <TabsContent value="tasks" className="space-y-2">
                  {(lead.tasks?.length ?? 0) === 0 ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">No follow-ups scheduled.</p>
                  ) : (
                    lead.tasks?.map((task) => (
                      <div key={task.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <p className="text-[13px] font-medium">{task.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {humanize(task.status)} · {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                          </p>
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="notes">
                  <NotesPanel notes={lead.notes} target={{ leadId: id }} invalidateKeys={[...invalidate]} canDelete={(note) => note.author?.id === user?.id || user?.role !== 'SALES_REP'} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lead details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[12.5px]">
              <DetailRow label="Owner" value={lead.owner?.name ?? 'Unassigned'} />
              <DetailRow label="Company" value={lead.companyName ?? '—'} />
              <DetailRow label="Job title" value={lead.jobTitle ?? '—'} />
              <DetailRow label="Created" value={formatDate(lead.createdAt)} />
              <DetailRow label="Last updated" value={formatDate(lead.updatedAt)} />
              <DetailRow label="Converted" value={isConverted ? 'Yes' : 'No'} />
            </CardContent>
          </Card>

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="text-[13px]">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete lead
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} />
      <ActivityFormDialog open={activityOpen} onOpenChange={setActivityOpen} target={{ leadId: id }} />
      <TaskFormDialog open={taskOpen} onOpenChange={setTaskOpen} defaults={{ leadId: id }} />
      <ConvertLeadDialog open={convertOpen} onOpenChange={setConvertOpen} lead={lead} onConverted={(contactId) => navigate(`/contacts/${contactId}`)} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete lead?"
        description={`${fullName(lead)} will be permanently removed.`}
        onConfirm={() => deleteMutation.mutate()}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete lead"
      />
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span className="max-w-[60%] truncate text-right font-medium">{value}</span>
    </div>
  );
}
