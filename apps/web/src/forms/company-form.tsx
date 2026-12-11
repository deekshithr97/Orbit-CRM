import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Company } from '@/types';
import { companiesService } from '@/services/companies.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField, TextareaField } from '@/components/shared/form-fields';
import { companyFormSchema, type CompanyFormValues } from './schemas';
import { formResolver } from './resolver';

export function CompanyFormDialog({
  open,
  onOpenChange,
  company,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company?: Company | null;
}) {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users } = useOptions();

  const form = useForm<CompanyFormValues>({
    resolver: formResolver(companyFormSchema),
    defaultValues: { name: '', industry: '', website: '', phone: '', address: '', employeeCount: undefined, annualRevenue: undefined, description: '', ownerId: '' },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: company?.name ?? '',
      industry: company?.industry ?? '',
      website: company?.website ?? '',
      phone: company?.phone ?? '',
      address: company?.address ?? '',
      employeeCount: company?.employeeCount ?? undefined,
      annualRevenue: company?.annualRevenue ?? undefined,
      description: company?.description ?? '',
      ownerId: company?.ownerId ?? '',
    });
  }, [open, company, form]);

  const mutation = useMutation({
    mutationFn: (values: CompanyFormValues) =>
      company
        ? companiesService.update(company.id, { ...values, ownerId: values.ownerId || undefined })
        : companiesService.create({ ...values, ownerId: values.ownerId || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      queryClient.invalidateQueries({ queryKey: ['company'] });
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(company ? 'Company updated' : 'Company created');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={company ? 'Edit company' : 'New company'}
      description="Accounts group contacts, deals and activity in one place."
      size="lg"
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={company ? 'Save changes' : 'Create company'}
    >
      <FormGrid>
        <TextField label="Company name" required placeholder="Aster Labs" className="sm:col-span-2" error={form.formState.errors.name?.message} {...form.register('name')} />
        <TextField label="Industry" placeholder="Technology" {...form.register('industry')} />
        <TextField label="Website" placeholder="https://example.com" {...form.register('website')} />
        <TextField label="Phone" placeholder="+91 80 0000 0000" {...form.register('phone')} />
        <TextField label="Employee count" type="number" placeholder="250" error={form.formState.errors.employeeCount?.message} {...form.register('employeeCount')} />
        <TextField label="Annual revenue" type="number" placeholder="50000000" hint="Amount in your workspace currency" error={form.formState.errors.annualRevenue?.message} {...form.register('annualRevenue')} />
        {isManager && (
          <SelectField control={form.control} name="ownerId" label="Account owner" placeholder="Unassigned" options={users.map((user) => ({ value: user.id, label: user.name }))} />
        )}
        <TextField label="Address" placeholder="Street, city, state" className="sm:col-span-2" {...form.register('address')} />
        <TextareaField label="Description" placeholder="What does this company do?" className="sm:col-span-2" rows={3} {...form.register('description')} />
      </FormGrid>
    </FormDialog>
  );
}
