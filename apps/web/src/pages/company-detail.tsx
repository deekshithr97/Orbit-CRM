import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, Globe, Mail, MapPin, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { Company } from '@/types';
import { companiesService } from '@/services/companies.service';
import { useAuth } from '@/hooks/use-auth';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDate, formatNumber } from '@/lib/format';
import { fullName } from '@/lib/utils';
import { PageHeader } from '@/components/shared/page-header';
import { StatusBadge } from '@/components/shared/badges';
import { ActivityTimeline } from '@/components/shared/activity-timeline';
import { NotesPanel } from '@/components/shared/notes-panel';
import { ErrorState, LoadingState } from '@/components/shared/states';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { CompanyFormDialog } from '@/forms/company-form';
import { ActivityFormDialog } from '@/forms/activity-form';
import { ContactFormDialog } from '@/forms/contact-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function CompanyDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const query = useQuery({ queryKey: queryKeys.company(id), queryFn: () => companiesService.get(id), enabled: !!id });
  const company = query.data as Company | undefined;

  const deleteMutation = useMutation({
    mutationFn: () => companiesService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('Company deleted');
      navigate('/companies');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (query.isLoading) return <LoadingState label="Loading company" />;
  if (query.isError || !company) {
    return (
      <Card>
        <ErrorState message={query.error instanceof Error ? query.error.message : undefined} onRetry={() => void query.refetch()} />
      </Card>
    );
  }

  const openDeals = company.deals?.filter((deal) => !['WON', 'LOST'].includes(deal.stage)) ?? [];
  const wonRevenue = company.deals?.filter((deal) => deal.stage === 'WON').reduce((sum, deal) => sum + deal.value, 0) ?? 0;
  const openValue = openDeals.reduce((sum, deal) => sum + deal.value, 0);
  const invalidate = [['company', id], ['companies'], ['dashboard']] as const;

  return (
    <div className="space-y-5">
      <Link to="/companies" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to companies
      </Link>

      <PageHeader
        title={company.name}
        description={company.industry ?? 'Account'}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setActivityOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Log activity
            </Button>
            <Button variant="outline" size="sm" onClick={() => setContactOpen(true)}>
              <Users className="h-3.5 w-3.5" /> Add contact
            </Button>
            <Button size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-medium text-muted-foreground">Open pipeline</p>
                <p className="metric-value mt-1">{formatCurrency(openValue, { compact: true })}</p>
                <p className="text-[11px] text-muted-foreground">{openDeals.length} open deals</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-medium text-muted-foreground">Won revenue</p>
                <p className="metric-value mt-1">{formatCurrency(wonRevenue, { compact: true })}</p>
                <p className="text-[11px] text-muted-foreground">{company.deals?.filter((deal) => deal.stage === 'WON').length ?? 0} closed deals</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] font-medium text-muted-foreground">Contacts</p>
                <p className="metric-value mt-1">{formatNumber(company.contacts?.length ?? 0)}</p>
                <p className="text-[11px] text-muted-foreground">People at this account</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardContent className="p-5">
              <Tabs defaultValue="contacts">
                <TabsList>
                  <TabsTrigger value="contacts">Contacts ({company.contacts?.length ?? 0})</TabsTrigger>
                  <TabsTrigger value="deals">Deals ({company.deals?.length ?? 0})</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                  <TabsTrigger value="notes">Notes ({company.notes?.length ?? 0})</TabsTrigger>
                </TabsList>

                <TabsContent value="contacts" className="space-y-2">
                  {(company.contacts?.length ?? 0) === 0 ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">No contacts at this company yet.</p>
                  ) : (
                    company.contacts?.map((contact) => (
                      <Link
                        key={contact.id}
                        to={`/contacts/${contact.id}`}
                        className="flex items-center justify-between rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                      >
                        <div>
                          <p className="text-[13px] font-medium">{fullName(contact)}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {contact.jobTitle ?? 'Contact'} · {contact.email}
                          </p>
                        </div>
                        <StatusBadge status={contact.status} />
                      </Link>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="deals" className="space-y-2">
                  {(company.deals?.length ?? 0) === 0 ? (
                    <p className="py-8 text-center text-[13px] text-muted-foreground">No deals for this account yet.</p>
                  ) : (
                    company.deals?.map((deal) => (
                      <div key={deal.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                        <div>
                          <p className="text-[13px] font-medium">{deal.title}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {deal.owner?.name ?? 'Unassigned'} · {deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : 'No close date'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[13px] font-medium tabular-nums">{formatCurrency(deal.value)}</p>
                          <StatusBadge status={deal.stage} />
                        </div>
                      </div>
                    ))
                  )}
                </TabsContent>

                <TabsContent value="activity">
                  <ActivityTimeline activities={company.activities} />
                </TabsContent>

                <TabsContent value="notes">
                  <NotesPanel notes={company.notes} target={{ companyId: id }} invalidateKeys={[...invalidate]} canDelete={(note) => note.author?.id === user?.id || user?.role !== 'SALES_REP'} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Company profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-[12.5px]">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Building2 className="h-3.5 w-3.5" /> Industry
                </span>
                <span className="font-medium">{company.industry ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Globe className="h-3.5 w-3.5" /> Website
                </span>
                {company.website ? (
                  <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noreferrer" className="max-w-[60%] truncate font-medium text-primary hover:underline">
                    {company.website.replace(/^https?:\/\//, '')}
                  </a>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Phone className="h-3.5 w-3.5" /> Phone
                </span>
                <span className="font-medium">{company.phone ?? '—'}</span>
              </div>
              <div className="flex items-start justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" /> Address
                </span>
                <span className="max-w-[60%] text-right font-medium">{company.address ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Users className="h-3.5 w-3.5" /> Employees
                </span>
                <span className="font-medium">{company.employeeCount ? formatNumber(company.employeeCount) : '—'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <Mail className="h-3.5 w-3.5" /> Owner
                </span>
                <span className="font-medium">{company.owner?.name ?? 'Unassigned'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">Annual revenue</span>
                <span className="font-medium">{company.annualRevenue ? formatCurrency(company.annualRevenue, { compact: true }) : '—'}</span>
              </div>
            </CardContent>
          </Card>

          {company.description && (
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[12.5px] leading-relaxed text-muted-foreground">{company.description}</p>
              </CardContent>
            </Card>
          )}

          <Card className="border-destructive/20">
            <CardHeader>
              <CardTitle className="text-[13px]">Danger zone</CardTitle>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" className="w-full text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" /> Delete company
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <CompanyFormDialog open={editOpen} onOpenChange={setEditOpen} company={company} />
      <ContactFormDialog open={contactOpen} onOpenChange={setContactOpen} contact={{ companyId: id } as never} />
      <ActivityFormDialog open={activityOpen} onOpenChange={setActivityOpen} target={{ companyId: id }} />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete company?"
        description={`${company.name} will be removed permanently. Linked contacts and deals keep their history but lose this account.`}
        onConfirm={() => deleteMutation.mutate()}
        isPending={deleteMutation.isPending}
        confirmLabel="Delete company"
      />
    </div>
  );
}
