'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Defect = {
  id: string;
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: string;
  reporter_name: string;
  assignee_name?: string | null;
  repro_steps?: string | null;
  environment?: string | null;
  created_at: string;
};

const ROLE_ACTIONS: Record<string, string[]> = {
  owner: ['assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  company_admin: ['assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  manager: ['assigned', 'in_progress', 'fixed', 'retest', 'verified', 'closed', 'reopened'],
  developer: ['in_progress', 'fixed'],
  tester: ['retest', 'verified', 'reopened'],
  member: [],
};

export default function DefectsPage() {
  const { profile, canAccess } = useAuth();
  const [defects, setDefects] = useState<Defect[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('high');
  const [assignee, setAssignee] = useState('');
  const [repro, setRepro] = useState('');
  const [env, setEnv] = useState('Android APK');

  const canCreate = canAccess('defects_qa', 'create');
  const canEdit = canAccess('defects_qa', 'edit');
  const canDelete = canAccess('defects_qa', 'delete');
  const roleActions = ROLE_ACTIONS[profile?.role || 'member'] || [];

  const load = useCallback(async () => {
    try {
      const payload = await apiFetch<{ items: Defect[] }>('/api/v1/defects');
      setDefects(payload.items || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load defects');
    }
  }, []);

  useEffect(() => {
    if (!profile) return;
    void load();
    const interval = setInterval(() => void load(), 10000);
    return () => clearInterval(interval);
  }, [profile, load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<Defect>('/api/v1/defects', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          severity,
          assignee_name: assignee.trim() || null,
          repro_steps: repro.trim() || null,
          environment: env.trim() || null,
        }),
      });
      setDefects((prev) => [created, ...prev]);
      setTitle('');
      setAssignee('');
      setRepro('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create defect');
    }
  }

  async function handleTransition(defectId: string, status: string) {
    try {
      const updated = await apiFetch<Defect>(`/api/v1/defects/${encodeURIComponent(defectId)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setDefects((prev) => prev.map((d) => (d.id === defectId ? updated : d)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transition blocked by RBAC');
    }
  }

  async function handleDelete(defect: Defect) {
    if (!window.confirm(`Delete defect "${defect.title}"?`)) return;
    try {
      await apiFetch(`/api/v1/defects/${encodeURIComponent(defect.id)}`, { method: 'DELETE' });
      setDefects((prev) => prev.filter((d) => d.id !== defect.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  return (
    <Shell title="Defects & QA">
      <main className="mx-auto max-w-[1200px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-electric">Corporate QA workflow</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">Defects & QA</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Developers mark <span className="font-bold text-ink">In Progress / Fixed</span>. Testers mark <span className="font-bold text-ink">Retest / Verified / Reopened</span>.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-100"
            >
              {showForm ? 'Cancel' : '+ Report defect'}
            </button>
          )}
        </div>

        {showForm && canCreate && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-6 space-y-3 rounded-2xl border border-blue-100 bg-white p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Defect summary"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric lg:col-span-2"
              />
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Defect['severity'])}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <input
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="Assign developer"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={repro}
                onChange={(e) => setRepro(e.target.value)}
                placeholder="Steps to reproduce"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric sm:col-span-2"
              />
              <input
                value={env}
                onChange={(e) => setEnv(e.target.value)}
                placeholder="Environment"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white">
                Submit defect
              </button>
            </div>
          </form>
        )}

        {error && (
          <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">
            {error}
          </div>
        )}

        <SectionCard title={`Tracked defects (${defects.length})`} subtitle={`Your role: ${profile?.role || 'guest'}`} className="mt-6">
          <div className="mt-4 space-y-3">
            {defects.length ? (
              defects.map((defect) => (
                <div key={defect.id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                            defect.severity === 'critical'
                              ? 'bg-red-50 text-red-700'
                              : defect.severity === 'high'
                                ? 'bg-orange-50 text-orange-700'
                                : 'bg-blue-50 text-electric'
                          }`}
                        >
                          {defect.severity}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-600">
                          {defect.status.replace('_', ' ')}
                        </span>
                        {defect.environment && (
                          <span className="text-[11px] text-slate-400">{defect.environment}</span>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-extrabold text-ink">{defect.title}</h3>
                      <p className="mt-1 text-xs text-slate-500">
                        Reported by {defect.reporter_name}
                        {defect.assignee_name ? ` · Assigned to ${defect.assignee_name}` : ''}
                      </p>
                      {defect.repro_steps && (
                        <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                          {defect.repro_steps}
                        </p>
                      )}
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(defect)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-400 hover:border-red-200 hover:text-red-600"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                  {canEdit && roleActions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {roleActions
                        .filter((status) => status !== defect.status)
                        .map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => void handleTransition(defect.id, status)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold capitalize text-slate-600 hover:border-electric hover:text-electric"
                          >
                            → {status.replace('_', ' ')}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                No defects reported yet.
              </div>
            )}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
