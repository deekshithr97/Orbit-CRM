import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, BarChart3, KanbanSquare, Loader2, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { errorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/form-field';
import { OrbitMark } from '@/components/layout/brand';

interface LoginValues {
  email: string;
  password: string;
}

const HIGHLIGHTS = [
  { icon: KanbanSquare, title: 'Pipeline that moves', text: 'Drag deals through every stage and see the forecast update instantly.' },
  { icon: Users, title: 'One record, every detail', text: 'Contacts, accounts, tasks and history stay connected.' },
  { icon: BarChart3, title: 'Numbers you trust', text: 'Every metric is calculated from your live PostgreSQL data.' },
];

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';

  useEffect(() => {
    if (isAuthenticated) navigate(redirectTo, { replace: true });
  }, [isAuthenticated, navigate, redirectTo]);

  const form = useForm<LoginValues>({
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    setSubmitting(true);
    try {
      await login(values.email, values.password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      <div className="relative hidden w-[46%] flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="absolute inset-0 subtle-grid opacity-[0.14]" />
        <div className="pointer-events-none absolute -right-32 top-1/4 h-[420px] w-[420px] rounded-full bg-primary/25 blur-[110px]" />

        <div className="relative flex items-center gap-2.5">
          <OrbitMark />
          <div>
            <p className="font-display text-[15px] font-semibold">Orbit CRM</p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-sidebar-muted">Revenue workspace</p>
          </div>
        </div>

        <div className="relative max-w-md space-y-8">
          <div>
            <h1 className="font-display text-[34px] font-semibold leading-[1.15] tracking-tight">
              Your revenue,<br /> in one orbit.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-sidebar-muted">
              Orbit brings pipeline, accounts and follow-ups into a calm workspace your team will actually use.
            </p>
          </div>

          <ul className="space-y-4">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.08]">
                  <item.icon className="h-4 w-4 text-[hsl(var(--sidebar-active))]" />
                </span>
                <div>
                  <p className="text-[13px] font-medium">{item.title}</p>
                  <p className="text-[12px] leading-relaxed text-sidebar-muted">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] text-sidebar-muted/70">Session protected · Argon2id · CSRF · RBAC</p>
      </div>

      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[380px] animate-fade-in-up">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <OrbitMark />
            <p className="font-display text-[15px] font-semibold">Orbit CRM</p>
          </div>

          <h2 className="font-display text-[22px] font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">Use your workspace credentials to continue.</p>

          <form className="mt-7 space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
            <Field label="Work email" htmlFor="email">
              <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" className="h-10" {...form.register('email', { required: true })} />
            </Field>
            <Field label="Password" htmlFor="password">
              <Input id="password" type="password" autoComplete="current-password" placeholder="••••••••" className="h-10" {...form.register('password', { required: true })} />
            </Field>

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/8 p-3 text-[12px] text-destructive">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" className="h-10 w-full justify-between" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign in'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-8 rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Development accounts</p>
              <dl className="mt-2 space-y-1 text-[11px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Administrator</dt>
                  <dd className="font-medium">admin@orbitcrm.dev / OrbitAdmin@123</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Sales manager</dt>
                  <dd className="font-medium">manager@orbitcrm.dev / OrbitDemo@123</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Sales rep</dt>
                  <dd className="font-medium">rohan@orbitcrm.dev / OrbitDemo@123</dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
