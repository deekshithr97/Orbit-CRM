import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Activity } from '@/types';
import { activitiesService } from '@/services/activities.service';
import { useOptions } from '@/hooks/use-options';
import { errorMessage } from '@/lib/api';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField, TextareaField } from '@/components/shared/form-fields';
import { activityFormSchema, type ActivityFormValues } from './schemas';
import { formResolver } from './resolver';

export function ActivityFormDialog({
  open,
  onOpenChange,
  activity,
  target,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activity?: Activity | null;
  target?: { contactId?: string; companyId?: string; leadId?: string; dealId?: string };
}) {
  const queryClient = useQueryClient();
  const { contacts, companies, leads, deals } = useOptions();

  const form = useForm<ActivityFormValues>({
    resolver: formResolver(activityFormSchema),
    defaultValues: {
      type: 'CALL',
      subject: '',
      description: '',
      occurredAt: new Date().toISOString().slice(0, 16),
      contactId: '',
      companyId: '',
      leadId: '',
      dealId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      type: activity?.type ?? 'CALL',
      subject: activity?.subject ?? '',
      description: activity?.description ?? '',
      occurredAt: (activity?.occurredAt ?? new Date().toISOString()).slice(0, 16),
      contactId: activity?.contactId ?? target?.contactId ?? '',
      companyId: activity?.companyId ?? target?.companyId ?? '',
      leadId: activity?.leadId ?? target?.leadId ?? '',
      dealId: activity?.dealId ?? target?.dealId ?? '',
    });
  }, [open, activity, target, form]);

  const mutation = useMutation({
    mutationFn: (values: ActivityFormValues) => {
      const payload = {
        ...values,
        occurredAt: values.occurredAt ? new Date(values.occurredAt).toISOString() : undefined,
        contactId: values.contactId || null,
        companyId: values.companyId || null,
        leadId: values.leadId || null,
        dealId: values.dealId || null,
      };
      return activity ? activitiesService.update(activity.id, payload) : activitiesService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['activities'] });
      queryClient.invalidateQueries({ queryKey: ['contact'] });
      queryClient.invalidateQueries({ queryKey: ['company'] });
      queryClient.invalidateQueries({ queryKey: ['lead'] });
      queryClient.invalidateQueries({ queryKey: ['deal'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(activity ? 'Activity updated' : 'Activity logged');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={activity ? 'Edit activity' : 'Log activity'}
      description="Record a call, email, meeting or note against a record."
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={activity ? 'Save changes' : 'Log activity'}
    >
      <FormGrid>
        <SelectField
          control={form.control}
          name="type"
          label="Type"
          options={[
            { value: 'CALL', label: 'Call' },
            { value: 'EMAIL', label: 'Email' },
            { value: 'MEETING', label: 'Meeting' },
            { value: 'NOTE', label: 'Note' },
          ]}
        />
        <TextField label="Date & time" type="datetime-local" {...form.register('occurredAt')} />
        <TextField label="Subject" required placeholder="Discovery call" className="sm:col-span-2" error={form.formState.errors.subject?.message} {...form.register('subject')} />
        <SelectField
          control={form.control}
          name="dealId"
          label="Deal"
          placeholder="No deal"
          options={deals.map((deal) => ({ value: deal.id, label: deal.title }))}
        />
        <SelectField
          control={form.control}
          name="contactId"
          label="Contact"
          placeholder="No contact"
          options={contacts.map((contact) => ({ value: contact.id, label: `${contact.firstName} ${contact.lastName}` }))}
        />
        <SelectField
          control={form.control}
          name="companyId"
          label="Company"
          placeholder="No company"
          options={companies.map((company) => ({ value: company.id, label: company.name }))}
        />
        <SelectField
          control={form.control}
          name="leadId"
          label="Lead"
          placeholder="No lead"
          options={leads.map((lead) => ({ value: lead.id, label: `${lead.firstName} ${lead.lastName}` }))}
        />
        <TextareaField label="Details" placeholder="What happened?" className="sm:col-span-2" rows={3} {...form.register('description')} />
      </FormGrid>
    </FormDialog>
  );
}
