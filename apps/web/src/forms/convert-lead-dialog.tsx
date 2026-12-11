import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Lead } from '@/types';
import { leadsService } from '@/services/leads.service';
import { useOptions } from '@/hooks/use-options';
import { errorMessage } from '@/lib/api';
import { formatCurrency } from '@/lib/format';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField } from '@/components/shared/form-fields';
import { Switch } from '@/components/ui/switch';
import { convertLeadSchema, type ConvertLeadValues } from './schemas';
import { formResolver } from './resolver';

export function ConvertLeadDialog({
  open,
  onOpenChange,
  lead,
  onConverted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead: Lead | null;
  onConverted?: (contactId: string) => void;
}) {
  const queryClient = useQueryClient();
  const { companies } = useOptions();

  const form = useForm<ConvertLeadValues>({
    resolver: formResolver(convertLeadSchema),
    defaultValues: {
      createDeal: true,
      dealTitle: '',
      dealValue: lead?.value ?? 0,
      dealStage: 'QUALIFICATION',
      expectedCloseDate: '',
      contactStatus: 'ACTIVE',
      companyId: '',
    },
  });

  useEffect(() => {
    if (!open || !lead) return;
    form.reset({
      createDeal: true,
      dealTitle: `${lead?.companyName || `${lead?.firstName ?? ''} ${lead?.lastName ?? ''}`} — New opportunity`,
      dealValue: lead?.value ?? 0,
      dealStage: 'QUALIFICATION',
      expectedCloseDate: '',
      contactStatus: 'ACTIVE',
      companyId: '',
    });
  }, [open, lead, form]);

  if (!lead) return null;

  const mutation = useMutation({
    mutationFn: (values: ConvertLeadValues) =>
      leadsService.convert(lead.id, {
        createDeal: values.createDeal,
        dealTitle: values.dealTitle,
        dealValue: values.dealValue,
        dealStage: values.dealStage,
        expectedCloseDate: values.expectedCloseDate || undefined,
        contactStatus: values.contactStatus,
        companyId: values.companyId || undefined,
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['lead', lead.id] });
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success('Lead converted');
      onOpenChange(false);
      onConverted?.(result.contact.id);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const createDeal = form.watch('createDeal');

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Convert lead"
      description={`${lead.firstName} ${lead.lastName} will become a contact. Everything runs in one transaction.`}
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel="Convert lead"
    >
      <FormGrid>
        <SelectField
          control={form.control}
          name="contactStatus"
          label="Contact status"
          options={[
            { value: 'ACTIVE', label: 'Active customer' },
            { value: 'PROSPECT', label: 'Prospect' },
          ]}
        />
        <SelectField
          control={form.control}
          name="companyId"
          label="Link to company"
          placeholder="No company"
          options={companies.map((company) => ({ value: company.id, label: company.name }))}
        />
      </FormGrid>

      <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
        <div>
          <p className="text-[13px] font-medium">Create a deal</p>
          <p className="text-[11px] text-muted-foreground">Start a pipeline opportunity worth {formatCurrency(lead.value)}.</p>
        </div>
        <Switch checked={createDeal} onCheckedChange={(checked) => form.setValue('createDeal', checked)} />
      </div>

      {createDeal && (
        <FormGrid>
          <TextField label="Deal title" className="sm:col-span-2" {...form.register('dealTitle')} />
          <TextField label="Deal value" type="number" {...form.register('dealValue')} />
          <SelectField
            control={form.control}
            name="dealStage"
            label="Starting stage"
            options={[
              { value: 'QUALIFICATION', label: 'Qualification' },
              { value: 'PROPOSAL', label: 'Proposal' },
              { value: 'NEGOTIATION', label: 'Negotiation' },
            ]}
          />
          <TextField label="Expected close date" type="date" {...form.register('expectedCloseDate')} />
        </FormGrid>
      )}
    </FormDialog>
  );
}
