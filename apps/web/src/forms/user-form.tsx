import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { User } from '@/types';
import { usersService } from '@/services/users.service';
import { errorMessage } from '@/lib/api';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField } from '@/components/shared/form-fields';
import { Switch } from '@/components/ui/switch';
import { userFormSchema, type UserFormValues } from './schemas';
import { formResolver } from './resolver';

export function UserFormDialog({
  open,
  onOpenChange,
  userRecord,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userRecord?: User | null;
}) {
  const queryClient = useQueryClient();

  const form = useForm<UserFormValues>({
    resolver: formResolver(userFormSchema),
    defaultValues: { name: '', email: '', password: '', role: 'SALES_REP', jobTitle: '', phone: '', isActive: true },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      name: userRecord?.name ?? '',
      email: userRecord?.email ?? '',
      password: '',
      role: userRecord?.role ?? 'SALES_REP',
      jobTitle: userRecord?.jobTitle ?? '',
      phone: userRecord?.phone ?? '',
      isActive: userRecord?.isActive ?? true,
    });
  }, [open, userRecord, form]);

  const mutation = useMutation({
    mutationFn: (values: UserFormValues) => {
      if (userRecord) {
        const { password, ...rest } = values;
        return usersService.update(userRecord.id, password ? { ...rest, password } : rest);
      }
      return usersService.create(values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['meta'] });
      toast.success(userRecord ? 'Employee updated' : 'Employee invited');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const isActive = form.watch('isActive');

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={userRecord ? 'Edit employee' : 'Add employee'}
      description="Passwords are hashed with Argon2id and never shown again."
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={userRecord ? 'Save changes' : 'Create account'}
    >
      <FormGrid>
        <TextField label="Full name" required placeholder="Priya Sharma" error={form.formState.errors.name?.message} {...form.register('name')} />
        <TextField label="Work email" required type="email" placeholder="priya@company.com" error={form.formState.errors.email?.message} {...form.register('email')} />
        <TextField
          label={userRecord ? 'New password (optional)' : 'Temporary password'}
          type="password"
          required={!userRecord}
          placeholder="At least 8 characters"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <SelectField
          control={form.control}
          name="role"
          label="Role"
          options={[
            { value: 'ADMIN', label: 'Administrator' },
            { value: 'SALES_MANAGER', label: 'Sales manager' },
            { value: 'SALES_REP', label: 'Sales representative' },
          ]}
        />
        <TextField label="Job title" placeholder="Account Executive" {...form.register('jobTitle')} />
        <TextField label="Phone" placeholder="+91 98000 00000" {...form.register('phone')} />
        <div className="flex items-center justify-between rounded-lg border border-border p-3 sm:col-span-2">
          <div>
            <p className="text-[13px] font-medium">Account active</p>
            <p className="text-[11px] text-muted-foreground">Inactive accounts cannot sign in.</p>
          </div>
          <Switch checked={isActive} onCheckedChange={(checked) => form.setValue('isActive', checked)} />
        </div>
      </FormGrid>
    </FormDialog>
  );
}
