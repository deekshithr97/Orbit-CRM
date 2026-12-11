import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Lead } from '@/types';
import { leadsService } from '@/services/leads.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField, TextareaField } from '@/components/shared/form-fields';
import { leadFormSchema, type LeadFormValues } from './schemas';
import { formResolver } from './resolver';

const SOURCE_OPTIONS = ['WEBSITE', 'REFERRAL', 'COLD_CALL', 'EMAIL_CAMPAIGN', 'SOCIAL', 'EVENT', 'PARTNER', 'OTHER'].map((value) => ({
  value,
  label: value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' '),
}));

export function LeadFormDialog({
  open,
  onOpenChange,
  lead,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: Lead | null;
}) {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();

  const form = useForm<LeadFormValues>({
    resolver: formResolver(leadFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      companyName: '',
      jobTitle: '',
      source: 'WEBSITE',
      status: 'NEW',
      value: 0,
      notes: '',
      ownerId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      firstName: lead?.firstName ?? '',
      lastName: lead?.lastName ?? '',
      email: lead?.email ?? '',
      phone: lead?.phone ?? '',
      companyName: lead?.companyName ?? '',
      jobTitle: lead?.jobTitle ?? '',
      source: lead?.source ?? 'WEBSITE',
      status: lead?.status ?? 'NEW',
      value: lead?.value ?? 0,
      notes: lead?.description ?? '',
      ownerId: lead?.ownerId ?? '',
    });
  }, [open, lead, form]);

  const mutation = useMutation({
    mutationFn: (values: LeadFormValues) => {
      const payload = { ...values, ownerId: values.ownerId || undefined };
      return lead ? leadsService.update(lead.id, payload) : leadsService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['lead'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(lead ? 'Lead updated' : 'Lead created');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={lead ? 'Edit lead' : 'New lead'}
      description="Capture an inbound or outbound opportunity."
      size="lg"
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={lead ? 'Save changes' : 'Create lead'}
    >
      <FormGrid>
        <TextField label="First name" required placeholder="Harsh" error={form.formState.errors.firstName?.message} {...form.register('firstName')} />
        <TextField label="Last name" required placeholder="Patel" error={form.formState.errors.lastName?.message} {...form.register('lastName')} />
        <TextField label="Email" required type="email" placeholder="harsh@company.com" error={form.formState.errors.email?.message} {...form.register('email')} />
        <TextField label="Phone" placeholder="+91 98000 00000" {...form.register('phone')} />
        <TextField label="Company" placeholder="Greenfield Agri" {...form.register('companyName')} />
        <TextField label="Job title" placeholder="Head of Operations" {...form.register('jobTitle')} />
        <SelectField control={form.control} name="source" label="Lead source" options={SOURCE_OPTIONS} />
        <SelectField
          control={form.control}
          name="status"
          label="Status"
          options={[
            { value: 'NEW', label: 'New' },
            { value: 'CONTACTED', label: 'Contacted' },
            { value: 'QUALIFIED', label: 'Qualified' },
            { value: 'UNQUALIFIED', label: 'Unqualified' },
          ]}
        />
        <TextField label="Estimated value" type="number" placeholder="500000" error={form.formState.errors.value?.message} {...form.register('value')} />
        {isManager && (
          <SelectField control={form.control} name="ownerId" label="Assigned to" placeholder="Unassigned" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
        <TextareaField label="Notes" placeholder="What does this lead need?" className="sm:col-span-2" rows={3} {...form.register('notes')} />
      </FormGrid>
    </FormDialog>
  );
}
