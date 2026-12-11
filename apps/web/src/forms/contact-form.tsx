import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Contact } from '@/types';
import { contactsService } from '@/services/contacts.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField } from '@/components/shared/form-fields';
import { contactFormSchema, type ContactFormValues } from './schemas';
import { formResolver } from './resolver';

const STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PROSPECT', label: 'Prospect' },
  { value: 'INACTIVE', label: 'Inactive' },
];

export function ContactFormDialog({
  open,
  onOpenChange,
  contact,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
}) {
  const queryClient = useQueryClient();
  const { isManager } = useAuth();
  const { users, companies } = useOptions();

  const form = useForm<ContactFormValues>({
    resolver: formResolver(contactFormSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      jobTitle: '',
      location: '',
      status: 'PROSPECT',
      companyId: '',
      ownerId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      firstName: contact?.firstName ?? '',
      lastName: contact?.lastName ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      jobTitle: contact?.jobTitle ?? '',
      location: contact?.location ?? '',
      status: contact?.status ?? 'PROSPECT',
      companyId: contact?.companyId ?? '',
      ownerId: contact?.ownerId ?? '',
    });
  }, [open, contact, form]);

  const mutation = useMutation({
    mutationFn: (values: ContactFormValues) => {
      const payload = {
        ...values,
        companyId: values.companyId || null,
        ownerId: values.ownerId || undefined,
      };
      return contact ? contactsService.update(contact.id, payload) : contactsService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
      queryClient.invalidateQueries({ queryKey: ['contact'] });
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(contact ? 'Contact updated' : 'Contact created');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={contact ? 'Edit contact' : 'New contact'}
      description={contact ? 'Update the contact details below.' : 'Add a person to your workspace.'}
      size="lg"
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={contact ? 'Save changes' : 'Create contact'}
    >
      <FormGrid>
        <TextField label="First name" required placeholder="Ananya" error={form.formState.errors.firstName?.message} {...form.register('firstName')} />
        <TextField label="Last name" required placeholder="Rao" error={form.formState.errors.lastName?.message} {...form.register('lastName')} />
        <TextField label="Email" required type="email" placeholder="ananya@company.com" error={form.formState.errors.email?.message} {...form.register('email')} />
        <TextField label="Phone" placeholder="+91 98000 00000" error={form.formState.errors.phone?.message} {...form.register('phone')} />
        <TextField label="Job title" placeholder="VP Engineering" {...form.register('jobTitle')} />
        <TextField label="Location" placeholder="Bengaluru, KA" {...form.register('location')} />
        <SelectField control={form.control} name="status" label="Status" options={STATUS_OPTIONS} />
        <SelectField
          control={form.control}
          name="companyId"
          label="Company"
          placeholder="No company"
          options={companies.map((company) => ({ value: company.id, label: company.name }))}
        />
        {isManager && (
          <SelectField
            control={form.control}
            name="ownerId"
            label="Owner"
            placeholder="Unassigned"
            options={users.map((user) => ({ value: user.id, label: user.name }))}
          />
        )}
      </FormGrid>
    </FormDialog>
  );
}
