import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { Task } from '@/types';
import { tasksService } from '@/services/tasks.service';
import { useOptions } from '@/hooks/use-options';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { toDateInputValue } from '@/lib/format';
import { FormDialog } from '@/components/shared/form-dialog';
import { FormGrid } from '@/components/ui/form-field';
import { SelectField, TextField, TextareaField } from '@/components/shared/form-fields';
import { taskFormSchema, type TaskFormValues } from './schemas';
import { formResolver } from './resolver';

export function TaskFormDialog({
  open,
  onOpenChange,
  task,
  defaults,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  task?: Task | null;
  defaults?: Partial<TaskFormValues>;
}) {
  const queryClient = useQueryClient();
  const { isManager, user } = useAuth();
  const { users, contacts, leads, deals } = useOptions();

  const form = useForm<TaskFormValues>({
    resolver: formResolver(taskFormSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: '',
      assigneeId: '',
      contactId: '',
      leadId: '',
      dealId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({
      title: task?.title ?? '',
      description: task?.description ?? '',
      priority: task?.priority ?? 'MEDIUM',
      status: task?.status ?? 'TODO',
      dueDate: toDateInputValue(task?.dueDate),
      assigneeId: task?.assigneeId ?? (isManager ? (user?.id ?? '') : user?.id ?? ''),
      contactId: task?.contactId ?? defaults?.contactId ?? '',
      leadId: task?.leadId ?? defaults?.leadId ?? '',
      dealId: task?.dealId ?? defaults?.dealId ?? '',
      ...defaults,
    });
  }, [open, task, defaults, form, isManager, user]);

  const mutation = useMutation({
    mutationFn: (values: TaskFormValues) => {
      const payload = {
        ...values,
        dueDate: values.dueDate || null,
        assigneeId: values.assigneeId || undefined,
        contactId: values.contactId || null,
        leadId: values.leadId || null,
        dealId: values.dealId || null,
      };
      return task ? tasksService.update(task.id, payload) : tasksService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      toast.success(task ? 'Task updated' : 'Task created');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? 'Edit task' : 'New task'}
      description="Tasks can be linked to any record in your workspace."
      isPending={mutation.isPending}
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      submitLabel={task ? 'Save changes' : 'Create task'}
    >
      <FormGrid>
        <TextField label="Title" required placeholder="Follow up on proposal" className="sm:col-span-2" error={form.formState.errors.title?.message} {...form.register('title')} />
        <SelectField
          control={form.control}
          name="priority"
          label="Priority"
          options={[
            { value: 'LOW', label: 'Low' },
            { value: 'MEDIUM', label: 'Medium' },
            { value: 'HIGH', label: 'High' },
            { value: 'URGENT', label: 'Urgent' },
          ]}
        />
        <SelectField
          control={form.control}
          name="status"
          label="Status"
          options={[
            { value: 'TODO', label: 'To do' },
            { value: 'IN_PROGRESS', label: 'In progress' },
            { value: 'COMPLETED', label: 'Completed' },
          ]}
        />
        <TextField label="Due date" type="date" {...form.register('dueDate')} />
        {isManager ? (
          <SelectField control={form.control} name="assigneeId" label="Assignee" placeholder="Assign to…" options={users.map((u) => ({ value: u.id, label: u.name }))} />
        ) : (
          <TextField label="Assignee" value={user?.name ?? ''} disabled readOnly />
        )}
        <SelectField
          control={form.control}
          name="dealId"
          label="Linked deal"
          placeholder="No deal"
          options={deals.map((deal) => ({ value: deal.id, label: deal.title }))}
        />
        <SelectField
          control={form.control}
          name="contactId"
          label="Linked contact"
          placeholder="No contact"
          options={contacts.map((contact) => ({ value: contact.id, label: `${contact.firstName} ${contact.lastName}` }))}
        />
        <SelectField
          control={form.control}
          name="leadId"
          label="Linked lead"
          placeholder="No lead"
          options={leads.map((lead) => ({ value: lead.id, label: `${lead.firstName} ${lead.lastName}` }))}
        />
        <TextareaField label="Description" placeholder="Add context…" className="sm:col-span-2" rows={3} {...form.register('description')} />
      </FormGrid>
    </FormDialog>
  );
}
