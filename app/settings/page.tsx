'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type WorkspaceSettings = {
  company_name: string;
  business_model: string;
  logo_url?: string | null;
  brand_color: string;
  timezone: string;
  working_hours_json: { start: string; end: string };
  notification_prefs_json: {
    mentions: boolean;
    assignments: boolean;
    status_changes: boolean;
    meetings: boolean;
  };
  sample_data_loaded: boolean;
};

export default function SettingsPage() {
  const { profile, canAccess, refreshProfile } = useAuth();
  const [settings, setSettings] = useState<WorkspaceSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canEdit = canAccess('settings', 'edit');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await apiFetch<WorkspaceSettings>('/api/v1/workspace/settings');
      setSettings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings');
    }
  }, [profile]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMsg(null);
    setError(null);
    try {
      const updated = await apiFetch<WorkspaceSettings>('/api/v1/workspace/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          company_name: settings.company_name,
          logo_url: settings.logo_url || null,
          brand_color: settings.brand_color,
          timezone: settings.timezone,
          working_hours_json: settings.working_hours_json,
          notification_prefs_json: settings.notification_prefs_json,
        }),
      });
      setSettings(updated);
      await refreshProfile();
      setMsg('Workspace settings saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving settings');
    } finally {
      setSaving(false);
    }
  }

  async function toggleSampleData(action: 'load' | 'clear') {
    setSampleBusy(true);
    setMsg(null);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/v1/workspace/sample-data', {
        method: action === 'load' ? 'POST' : 'DELETE',
      });
      setMsg(res.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sample data action failed');
    } finally {
      setSampleBusy(false);
    }
  }

  return (
    <Shell title="Settings">
      <main className="mx-auto max-w-[1000px] p-5 sm:p-8">
        <div>
          <p className="text-sm font-bold text-electric">Workspace configuration</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Settings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Company profile, timezone, working hours, notification preferences, and optional sample data.
          </p>
        </div>

        {msg && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-700">
            {msg}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs font-bold text-orange-700">
            {error}
          </div>
        )}

        {settings ? (
          <form onSubmit={(e) => void handleSave(e)} className="mt-6 space-y-6">
            <SectionCard title="Company profile & branding">
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Company name
                  <input
                    disabled={!canEdit}
                    value={settings.company_name}
                    onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Timezone
                  <select
                    disabled={!canEdit}
                    value={settings.timezone}
                    onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    {['UTC', 'Asia/Kolkata', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Singapore'].map((tz) => (
                      <option key={tz} value={tz}>{tz}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Logo URL (optional)
                  <input
                    disabled={!canEdit}
                    value={settings.logo_url || ''}
                    onChange={(e) => setSettings({ ...settings, logo_url: e.target.value })}
                    placeholder="https://..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Work start
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={settings.working_hours_json?.start || '09:00'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          working_hours_json: { ...settings.working_hours_json, start: e.target.value },
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Work end
                    <input
                      type="time"
                      disabled={!canEdit}
                      value={settings.working_hours_json?.end || '18:00'}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          working_hours_json: { ...settings.working_hours_json, end: e.target.value },
                        })
                      }
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                    />
                  </label>
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Notification preferences">
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['mentions', '@Mentions in chat & comments'],
                    ['assignments', 'Task & defect assignments'],
                    ['status_changes', 'QA / task status transitions'],
                    ['meetings', 'Calendar invites & reminders'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3.5 text-sm font-semibold dark:border-slate-800"
                  >
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={Boolean(settings.notification_prefs_json?.[key])}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          notification_prefs_json: {
                            ...settings.notification_prefs_json,
                            [key]: e.target.checked,
                          },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
              </div>
              {canEdit && (
                <div className="mt-5 flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"
                  >
                    {saving ? 'Saving…' : 'Save settings'}
                  </button>
                </div>
              )}
            </SectionCard>

            {canEdit && (
              <SectionCard
                title="Opt-in sample workspace data"
                subtitle="Records are tagged is_sample=true so you never confuse demo data with real work."
              >
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={sampleBusy || settings.sample_data_loaded}
                    onClick={() => void toggleSampleData('load')}
                    className="rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    {settings.sample_data_loaded ? 'Sample data loaded' : 'Load sample workspace'}
                  </button>
                  <button
                    type="button"
                    disabled={sampleBusy}
                    onClick={() => void toggleSampleData('clear')}
                    className="rounded-xl border border-red-200 px-4 py-2.5 text-xs font-bold text-red-600 disabled:opacity-50"
                  >
                    Clear sample data
                  </button>
                </div>
              </SectionCard>
            )}
          </form>
        ) : (
          <div className="mt-6 h-48 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        )}
      </main>
    </Shell>
  );
}
