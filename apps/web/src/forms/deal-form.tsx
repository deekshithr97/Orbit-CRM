import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Deal } from '@/types';
import { dealsService } from '@/services/deals.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { toDateInputValue } from '@/lib/format';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField, TextareaField } from '@/components/shared/form-fields';
import { dealFormSchema, type DealFormValues } from './schemas';
import { formResolver } from './resolver';

const STAGE_OPTIONS = [
  { value: 'QUALIFICATION', label: 'Qualification' },
  { value: 'PROPOSAL', label: 'Proposal' },
  { value: 'NEGOTIATION', label: 'Negotiation' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
];

export function DealFormDialog({
  open,
  onOpenChange,
  deal,
  defaultStage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal | null;
  defaultStage?: DealFormValues['stage'];
}) {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users, companies, contacts } = useOptions();

  const form = useForm<DealFormValues>({
    resolver: formResolver(dealFormSchema),
    defaultValues: {
      title: '',
      value: 0,
      stage: defaultStage ?? 'QUALIFICATION',
      expectedCloseDate: '',
      contactId: '',
      companyId: '',
      ownerId: '',
      lostReason: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: deal?.title ?? '',
      value: deal?.value ?? 0,
      stage: deal?.stage ?? defaultStage ?? 'QUALIFICATION',
      expectedCloseDate: toDateInputValue(deal?.expectedCloseDate),
      contactId: deal?.contactId ?? '',
      companyId: deal?.companyId ?? '',
      ownerId: deal?.ownerId ?? '',
      lostReason: deal?.lostReason ?? '',
    });
  }, [open, deal, defaultStage, form]);

  const mutation = useMutation({
    mutationFn: (values: DealFormValues) => {
      const payload = {
        ...values,
        contactId: values.contactId || null,
        companyId: values.companyId || null,
        ownerId: values.ownerId || undefined,
        expectedCloseDate: values.expectedCloseDate || null,
        lostReason: values.stage === 'LOST' ? values.lostReason || null : null,
      };
      return deal ? dealsService.update(deal.id, payload) : dealsService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deals'] });
      queryClient.invalidateQueries({ queryKey: ['deal'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      toast.success(deal ? 'Deal updated' : 'Deal created');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const stage = form.watch('stage');

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={deal ? 'Edit deal' : 'New deal'}
      description="Link the deal to a contact and account to keep reporting accurate."
      size="lg"
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={deal ? 'Save changes' : 'Create deal'}
    >
      <FormGrid>
        <TextField label="Deal title" required placeholder="Aster Labs — Platform retainer" className="sm:col-span-2" error={form.formState.errors.title?.message} {...form.register('title')} />
        <TextField label="Value" type="number" placeholder="1500000" error={form.formState.errors.value?.message} {...form.register('value')} />
        <SelectField control={form.control} name="stage" label="Stage" options={STAGE_OPTIONS} />
        <SelectField
          control={form.control}
          name="companyId"
          label="Company"
          placeholder="Select company"
          options={companies.map((company) => ({ value: company.id, label: company.name }))}
        />
        <SelectField
          control={form.control}
          name="contactId"
          label="Primary contact"
          placeholder="Select contact"
          options={contacts.map((contact) => ({ value: contact.id, label: `${contact.firstName} ${contact.lastName}` }))}
        />
        <TextField label="Expected close date" type="date" {...form.register('expectedCloseDate')} />
        {isManager && (
          <SelectField control={form.control} name="ownerId" label="Deal owner" placeholder="Unassigned" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
        {stage === 'LOST' && (
          <TextareaField label="Reason lost" placeholder="Budget deferred, chose competitor…" className="sm:col-span-2" rows={2} {...form.register('lostReason')} />
        )}
      </FormGrid>
    </FormDialog>
  );
}
