import type { ReactNode } from 'react';
import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';
import { Input, Textarea } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Field } from '@/components/ui/form-field';

interface BaseProps {
  label: string;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  disabled?: boolean;
  className?: string;
}

export function TextField({
  label,
  placeholder,
  required,
  hint,
  className,
  error,
  ...props
}: BaseProps & { error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = props.id ?? (props.name ? `field-${props.name}` : undefined);
  return (
    <Field label={label} htmlFor={id} required={required} error={error} hint={hint} className={className}>
      <Input id={id} placeholder={placeholder} {...props} />
    </Field>
  );
}

export function TextareaField({
  label,
  placeholder,
  required,
  hint,
  className,
  error,
  ...props
}: BaseProps & { error?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = props.id ?? (props.name ? `field-${props.name}` : undefined);
  return (
    <Field label={label} htmlFor={id} required={required} error={error} hint={hint} className={className}>
      <Textarea id={id} placeholder={placeholder} {...props} />
    </Field>
  );
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  options,
  required,
  hint,
  disabled,
  className,
}: {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
  options: Array<{ value: string; label: string }>;
  required?: boolean;
  hint?: string;
  disabled?: boolean;
  className?: string;
}) {
  const { field, fieldState } = useController({ control, name });
  const id = `field-${String(name)}`;

  return (
    <Field label={label} htmlFor={id} required={required} error={fieldState.error?.message} hint={hint} className={className}>
      <Select value={(field.value as string) || undefined} onValueChange={field.onChange} disabled={disabled}>
        <SelectTrigger id={id} aria-label={label}>
          <SelectValue placeholder={placeholder ?? 'Select…'} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export function FormSection({ title, description, children }: { title?: string; description?: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      {title && (
        <div>
          <p className="text-[13px] font-semibold">{title}</p>
          {description && <p className="text-[11px] text-muted-foreground">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}
