import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, KeyRound, Loader2, Palette, Save, UserCog } from 'lucide-react';
import { toast } from 'sonner';
import { insightsService } from '@/services/insights.service';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';
import { queryKeys } from '@/lib/query-client';
import { errorMessage } from '@/lib/api';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FormGrid } from '@/components/ui/form-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SGD', 'AUD', 'CAD', 'JPY'];
const THEMES: Array<{ value: 'light' | 'dark' | 'system'; label: string; hint: string }> = [
  { value: 'light', label: 'Light', hint: 'Bright workspace' },
  { value: 'dark', label: 'Dark', hint: 'Low light' },
  { value: 'system', label: 'System', hint: 'Follow OS' },
];

export function SettingsPage() {
  const { user, settings, canManageUsers, updateSettings, refresh } = useAuth();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();

  const [profile, setProfile] = useState({ name: user?.name ?? '', jobTitle: user?.jobTitle ?? '', phone: user?.phone ?? '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [workspace, setWorkspace] = useState({
    companyName: '',
    companyEmail: '',
    companyPhone: '',
    companyAddress: '',
    website: '',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd MMM yyyy',
  });

  const settingsQuery = useQuery({ queryKey: queryKeys.settings, queryFn: () => insightsService.getSettings() });

  useEffect(() => {
    if (settingsQuery.data) {
      const s = settingsQuery.data;
      setWorkspace({
        companyName: s.companyName,
        companyEmail: s.companyEmail ?? '',
        companyPhone: s.companyPhone ?? '',
        companyAddress: s.companyAddress ?? '',
        website: s.website ?? '',
        currency: s.currency,
        locale: s.locale,
        timezone: s.timezone,
        dateFormat: s.dateFormat,
      });
    }
  }, [settingsQuery.data]);

  const profileMutation = useMutation({
    mutationFn: () => insightsService.updateProfile({ ...profile, theme }),
    onSuccess: async () => {
      await refresh();
      toast.success('Profile updated');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const passwordMutation = useMutation({
    mutationFn: () => insightsService.changePassword({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }),
    onSuccess: () => {
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password updated. Other sessions signed out.');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const workspaceMutation = useMutation({
    mutationFn: () =>
      insightsService.updateSettings({
        ...workspace,
        companyEmail: workspace.companyEmail || null,
        companyPhone: workspace.companyPhone || null,
        companyAddress: workspace.companyAddress || null,
        website: workspace.website || null,
      }),
    onSuccess: (updated) => {
      updateSettings(updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.settings });
      queryClient.invalidateQueries({ queryKey: queryKeys.me });
      toast.success('Workspace settings saved');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const themeMutation = useMutation({
    mutationFn: (next: 'light' | 'dark' | 'system') => insightsService.updateProfile({ theme: next }),
    onSuccess: () => toast.success('Theme preference saved'),
    onError: (error) => toast.error(errorMessage(error)),
  });

  const passwordMismatch = passwords.newPassword.length > 0 && passwords.newPassword !== passwords.confirm;

  return (
    <div>
      <PageHeader title="Settings" description="Profile, workspace, security and appearance." />

      <Tabs defaultValue="profile">
        <TabsList className="mb-4">
          <TabsTrigger value="profile">
            <UserCog className="h-3.5 w-3.5" /> Profile
          </TabsTrigger>
          <TabsTrigger value="workspace">
            <Building2 className="h-3.5 w-3.5" /> Workspace
          </TabsTrigger>
          <TabsTrigger value="security">
            <KeyRound className="h-3.5 w-3.5" /> Security
          </TabsTrigger>
          <TabsTrigger value="preferences">
            <Palette className="h-3.5 w-3.5" /> Preferences
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Your profile</CardTitle>
              <CardDescription>Shown on records you own and activity you log.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormGrid>
                <Field label="Full name">
                  <Input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
                </Field>
                <Field label="Email">
                  <Input value={user?.email ?? ''} disabled readOnly />
                </Field>
                <Field label="Job title">
                  <Input value={profile.jobTitle} onChange={(event) => setProfile({ ...profile, jobTitle: event.target.value })} placeholder="Account Executive" />
                </Field>
                <Field label="Phone">
                  <Input value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+91 98000 00000" />
                </Field>
              </FormGrid>
              <div className="flex items-center justify-between border-t border-border pt-4">
                <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  Role <Badge variant="outline">{user?.role.replace('_', ' ')}</Badge>
                </div>
                <Button onClick={() => profileMutation.mutate()} disabled={profileMutation.isPending || !profile.name.trim()}>
                  {profileMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save profile
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workspace">
          <Card className="max-w-3xl">
            <CardHeader>
              <CardTitle>Workspace information</CardTitle>
              <CardDescription>
                Currency and locale control how every amount and date is shown.
                {!canManageUsers && ' Only administrators can change these values.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormGrid>
                <Field label="Company name">
                  <Input value={workspace.companyName} disabled={!canManageUsers} onChange={(event) => setWorkspace({ ...workspace, companyName: event.target.value })} />
                </Field>
                <Field label="Website">
                  <Input value={workspace.website} disabled={!canManageUsers} onChange={(event) => setWorkspace({ ...workspace, website: event.target.value })} placeholder="https://" />
                </Field>
                <Field label="Contact email">
                  <Input value={workspace.companyEmail} disabled={!canManageUsers} onChange={(event) => setWorkspace({ ...workspace, companyEmail: event.target.value })} />
                </Field>
                <Field label="Contact phone">
                  <Input value={workspace.companyPhone} disabled={!canManageUsers} onChange={(event) => setWorkspace({ ...workspace, companyPhone: event.target.value })} />
                </Field>
                <Field label="Address" className="sm:col-span-2">
                  <Input value={workspace.companyAddress} disabled={!canManageUsers} onChange={(event) => setWorkspace({ ...workspace, companyAddress: event.target.value })} />
                </Field>
                <Field label="Currency" hint="Initial default is INR">
                  <Select value={workspace.currency} onValueChange={(value) => setWorkspace({ ...workspace, currency: value })} disabled={!canManageUsers}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Locale">
                  <Select value={workspace.locale} onValueChange={(value) => setWorkspace({ ...workspace, locale: value })} disabled={!canManageUsers}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['en-IN', 'en-US', 'en-GB', 'en-AE', 'en-SG'].map((locale) => (
                        <SelectItem key={locale} value={locale}>
                          {locale}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Timezone">
                  <Select value={workspace.timezone} onValueChange={(value) => setWorkspace({ ...workspace, timezone: value })} disabled={!canManageUsers}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['Asia/Kolkata', 'UTC', 'Europe/London', 'America/New_York', 'Asia/Dubai', 'Asia/Singapore'].map((zone) => (
                        <SelectItem key={zone} value={zone}>
                          {zone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Date format">
                  <Select value={workspace.dateFormat} onValueChange={(value) => setWorkspace({ ...workspace, dateFormat: value })} disabled={!canManageUsers}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {['dd MMM yyyy', 'dd/MM/yyyy', 'MM/dd/yyyy', 'yyyy-MM-dd'].map((format) => (
                        <SelectItem key={format} value={format}>
                          {format}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </FormGrid>
              {canManageUsers && (
                <div className="flex justify-end border-t border-border pt-4">
                  <Button onClick={() => workspaceMutation.mutate()} disabled={workspaceMutation.isPending}>
                    {workspaceMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save workspace
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>Password</CardTitle>
              <CardDescription>Minimum 8 characters. All other sessions are signed out after a change.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Current password">
                <Input type="password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} autoComplete="current-password" />
              </Field>
              <Field label="New password">
                <Input type="password" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} autoComplete="new-password" />
              </Field>
              <Field label="Confirm new password" error={passwordMismatch ? 'Passwords do not match' : undefined}>
                <Input type="password" value={passwords.confirm} onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })} autoComplete="new-password" />
              </Field>
              <div className="flex justify-end border-t border-border pt-4">
                <Button
                  onClick={() => passwordMutation.mutate()}
                  disabled={passwordMutation.isPending || !passwords.currentPassword || passwords.newPassword.length < 12 || passwordMismatch}
                >
                  {passwordMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Update password
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preferences">
          <div className="max-w-3xl space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Your theme is saved to your profile and this browser.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-2 sm:grid-cols-3">
                  {THEMES.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        setTheme(option.value);
                        themeMutation.mutate(option.value);
                      }}
                      className={cn(
                        'flex flex-col items-start gap-1 rounded-lg border p-3 text-left transition-colors',
                        theme === option.value ? 'border-primary/50 bg-primary/5' : 'border-border hover:bg-muted/50',
                      )}
                    >
                      <span className="flex w-full items-center justify-between text-[13px] font-medium">
                        {option.label}
                        <span className={cn('h-3 w-3 rounded-full border', theme === option.value ? 'border-primary bg-primary' : 'border-border')} />
                      </span>
                      <span className="text-[11px] text-muted-foreground">{option.hint}</span>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Display defaults</CardTitle>
                <CardDescription>Currency and formatting come from the workspace settings.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-[12.5px]">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Currency</span>
                  <span className="font-medium">{settings?.currency ?? 'INR'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Locale</span>
                  <span className="font-medium">{settings?.locale ?? 'en-IN'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Timezone</span>
                  <span className="font-medium">{settings?.timezone ?? 'Asia/Kolkata'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Date format</span>
                  <span className="font-medium">{settings?.dateFormat ?? 'dd MMM yyyy'}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Session</CardTitle>
                <CardDescription>Server-side sessions expire after 24 hours of inactivity.</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between text-[12.5px]">
                <span className="text-muted-foreground">Email notifications</span>
                <Switch disabled checked={false} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
