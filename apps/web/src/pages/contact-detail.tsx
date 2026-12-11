import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, Building2, Calendar, CheckSquare, Mail, MapPin, Pencil, Phone, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Contact } from '@/types';
import { contactsService } from '@/services/contacts.service';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/format';
import { fullName, initials } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge, PriorityBadge } from '@/components/shared/badges';
import { ActivityTimeline } from '@/components/shared/activity-timeline';
import { NotesPanel } from '@/components/shared/notes-panel';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { ContactFormDialog } from '@/forms/contact-form';
import { ActivityFormDialog } from '@/forms/activity-form';
import { TaskFormDialog } from '@/forms/task-form';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function ContactDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({
    queryKey: queryKeys.contact(id),
    queryFn: () => contactsService.get(id),
    enabled: !!id,
  });

  const contact = query.data;

  const deleteMutation = useMutation({
    mutationFn: () => contactsService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      toast.success('Contact deleted');
      navigate('/contacts');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (query.isLoading) return <LoadingState label="Loading contact" />;
  if (query.isError || !contact) {
    return (
      <Card>
        <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const c = contact as Contact;
  const invalidate = [['contact', id], ['contacts'], ['dashboard']] as const;

  return (
    <div className="space-y-5">
      <Link to="/contacts" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to contacts
      </Link>

      <PageHeader
        title={fullName(c)}
        description={[c.jobTitle, c.company?.name].filter(Boolean).join(' · ') || 'Contact'}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setActivityOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Log activity
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTaskOpen(true)}>
              <CheckSquare className="h-3.5 w-3.5" /> Add task
            </Button>
            <Button size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <Card>
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center gap-4">
                <Avatar className="h-14 w-14">
                  <AvatarFallback className="text-sm">{initials(fullName(c))}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-lg font-semibold">{fullName(c)}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-[12px] text-muted-foreground">
                    {c.jobTitle ?? 'No job title'}
                    {c.company && (
                      <>
                        {' at '}
                        <Link to={`/companies/${c.company.id}`} className="font-medium text-primary hover:underline">
                          {c.company.name}
                        </Link>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <a href={`mailto:${c.email}`}>
                      <Mail className="h-3.5 w-3.5" /> Email
                    </a>
                  </Button>
                  {c.phone && (
                    <Button asChild variant="outline" size="sm">
                      <a href={`tel:${c.phone}`}>
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                    </Button>
                  )}
                </div>
              </div>

              <div className="mt-5 grid gap-3 border-t border-border pt-4 text-[12px] sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" /> <span className="truncate">{c.email}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> {c.phone ?? '—'}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> {c.location ?? '—'}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" /> Added {formatDate(c.createdAt)}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <Tabs defaultValue="activity">
                <TabsList>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                  <TabsTrigger value="deals">Deals ({c.deals?.length ?? 0})</TabsTrigger>
                  <TabsTrigger value="tasks">Tasks ({c.tasks?.length ?? 0})</TabsTrigger>
                  <TabsTrigger value="notes">Notes ({c.notes?.length ?? 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="activity">
                  <ActivityTimeline activities={c.activities} />
                </TabsContent>

                <TabsContent value="deals" className="space-y-2">
                  {(c.deals?.length ?? 0) === 0 ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">No deals linked to this contact yet.</p>
                  ) : (
                    c.deals?.map((deal) => (
                      <Link
                        key={deal.id}
                        to="/pipeline"
                        className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                            <Briefcase className="h-3.5 w-3.5" />
                          </span>
                          <div>
                            <p className="text-[13px] font-medium">{deal.title}</p>
                            <p className="text-[11px] text-muted-foreground">{deal.stage.replace('_', ' ').toLowerCase()}</p>
                          </div>
                        </div>
                        <span className="text-[13px] font-medium tabular-nums">{formatCurrency(deal.value)}</span>
                      </Link>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="tasks" className="space-y-2">
                  {(c.tasks?.length ?? 0) === 0 ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">No tasks for this contact.</p>
                  ) : (
                    c.tasks?.map((task) => (
                      <div key={task.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <p className="text-[13px] font-medium">{task.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {task.status.replace('_', ' ').toLowerCase()} · {task.dueDate ? formatDate(task.dueDate) : 'No due date'}
                          </p>
                        </div>
                        <PriorityBadge priority={task.priority} />
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="notes">
                  <NotesPanel notes={c.notes} target={{ contactId: id }} invalidateKeys={[...invalidate]} canDelete={(note) => note.author?.id === user?.id || user?.role !== 'SALES_REP'} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[12.5px]">
              <Row label="Owner" value={c.owner?.name ?? 'Unassigned'} />
              <Row label="Account" value={c.company?.name ?? '—'} icon={Building2} />
              <Row label="Status" value={<StatusBadge status={c.status} />} />
              <Row label="Location" value={c.location ?? '—'} />
              <Row label="Deals" value={String(c.deals?.length ?? 0)} />
              <Row label="Open tasks" value={String(c.tasks?.filter((task) => task.status !== 'COMPLETED').length ?? 0)} />
            </CardContent>
          </Card>

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="text-[13px]">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-[11px] text-muted-foreground">Deleting removes this contact and its notes.</p>
              <Button variant="outline" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete contact
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <ContactFormDialog open={editOpen} onOpenChange={setEditOpen} contact={c} />
      <ActivityFormDialog open={activityOpen} onOpenChange={setActivityOpen} target={{ contactId: id, companyId: c.companyId ?? undefined }} />
      <TaskFormDialog open={taskOpen} onOpenChange={setTaskOpen} defaults={{ contactId: id }} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete contact?"
        description={`${fullName(c)} will be permanently removed. This cannot be undone.`}
        onConfirm={() => deleteMutation.mutate()}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete contact"
      />
    </div>
  );
}

function Row({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon?: React.ElementType }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {Icon && <Icon className="h-3.5 w-3.5" />} {label}
      </span>
      <span className="max-w-[60%] truncate text-right font-medium text-foreground">{value}</span>
    </div>
  );
}
