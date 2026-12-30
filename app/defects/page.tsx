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
  expected_behavior?: string | null;
  actual_behavior?: string | null;
  environment?: string | null;
  linked_task_id?: string | null;
  created_at: string;
};
type Member = { user_id: string; display_name: string };
type Comment = { id: string; author_name: string; body: string; created_at: string };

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
  const [members, setMembers] = useState<Member[]>([]);
  const [selected, setSelected] = useState<Defect | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentDraft, setCommentDraft] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [severity, setSeverity] = useState<Defect['severity']>('high');
  const [assignee, setAssignee] = useState('');
  const [repro, setRepro] = useState('');
  const [expected, setExpected] = useState('');
  const [actual, setActual] = useState('');
  const [env, setEnv] = useState('Web + Android APK');
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canCreate = canAccess('defects_qa', 'create');
  const canEdit = canAccess('defects_qa', 'edit');
  const canDelete = canAccess('defects_qa', 'delete');
  const roleActions = ROLE_ACTIONS[profile?.role || 'member'] || [];

  const load = useCallback(async () => {
    if (!profile) return;
    const [dRes, mRes] = await Promise.allSettled([
      apiFetch<{ items: Defect[] }>('/api/v1/defects'),
      apiFetch<{ items: Member[] }>('/api/v1/members'),
    ]);
    if (dRes.status === 'fulfilled') setDefects(dRes.value.items || []);
    if (mRes.status === 'fulfilled') setMembers(mRes.value.items || []);
  }, [profile]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 10000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!selected) return;
    void apiFetch<{ items: Comment[] }>(`/api/v1/comments?entity_type=defect&entity_id=${selected.id}`)
      .then((res) => setComments(res.items || []))
      .catch(() => setComments([]));
  }, [selected]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<Defect>('/api/v1/defects', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          severity,
          assignee_name: assignee || null,
          repro_steps: repro.trim() || null,
          expected_behavior: expected.trim() || null,
          actual_behavior: actual.trim() || null,
          environment: env.trim() || null,
        }),
      });
      setDefects((prev) => [created, ...prev]);
      setTitle('');
      setRepro('');
      setExpected('');
      setActual('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create defect');
    }
  }

  async function handleTransition(id: string, status: string) {
    try {
      const updated = await apiFetch<Defect>(`/api/v1/defects/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      setDefects((prev) => prev.map((d) => (d.id === id ? updated : d)));
      if (selected?.id === id) setSelected(updated);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Blocked by RBAC transition rule');
    }
  }

  async function handleConvertToTask(defect: Defect) {
    try {
      await apiFetch(`/api/v1/defects/${defect.id}/convert-to-task`, { method: 'POST' });
      setNotice(`Converted "${defect.title}" into a linked Task on the Kanban board.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed');
    }
  }

  async function postComment(e: FormEvent) {
    e.preventDefault();
    if (!selected || !commentDraft.trim()) return;
    try {
      const c = await apiFetch<Comment>('/api/v1/comments', {
        method: 'POST',
        body: JSON.stringify({ entity_type: 'defect', entity_id: selected.id, body: commentDraft.trim() }),
      });
      setComments((prev) => [...prev, c]);
      setCommentDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post comment');
    }
  }

  return (
    <Shell title="Defects & QA">
      <main className="mx-auto max-w-[1280px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Role-enforced QA workflow</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Defects & QA</h1>
            <p className="mt-1 text-sm text-slate-400">
              Expected vs. actual behavior, reproduction steps, linked tasks, and comment timeline.
            </p>
          </div>
          {canCreate && (
            <button type="button" onClick={() => setShowForm((v) => !v)} className="rounded-xl bg-electric px-4 py-2.5 text-xs font-bold text-white">
              {showForm ? 'Cancel' : '+ Report defect'}
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-5 space-y-3 rounded-2xl border border-blue-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Defect summary" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm lg:col-span-2 dark:border-slate-700 dark:bg-slate-800" />
              <select value={severity} onChange={(e) => setSeverity(e.target.value as Defect['severity'])} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="">Unassigned</option>
                {members.map((m) => <option key={m.user_id} value={m.display_name}>{m.display_name}</option>)}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={expected} onChange={(e) => setExpected(e.target.value)} placeholder="Expected behavior" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
              <input value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Actual behavior" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input value={repro} onChange={(e) => setRepro(e.target.value)} placeholder="Steps to reproduce" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm sm:col-span-2 dark:border-slate-700 dark:bg-slate-800" />
              <input value={env} onChange={(e) => setEnv(e.target.value)} placeholder="Environment" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="flex justify-end"><button type="submit" className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white">Submit defect</button></div>
          </form>
        )}

        {notice && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-700">{notice}</div>}
        {error && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">{error}</div>}

        <div className={`mt-6 grid gap-6 ${selected ? 'lg:grid-cols-[1fr_360px]' : ''}`}>
          <SectionCard title={`Tracked defects (${defects.length})`}>
            <div className="mt-4 space-y-3">
              {defects.map((d) => (
                <div key={d.id} onClick={() => setSelected(d)} className="cursor-pointer rounded-xl border border-slate-100 p-4 transition hover:border-electric dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${d.severity === 'critical' ? 'bg-red-50 text-red-700' : d.severity === 'high' ? 'bg-orange-50 text-orange-700' : 'bg-blue-50 text-electric'}`}>{d.severity}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">{d.status.replace('_', ' ')}</span>
                    </div>
                    <div className="flex gap-2">
                      {canEdit && (
                        <button type="button" onClick={(e) => { e.stopPropagation(); void handleConvertToTask(d); }} className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-electric">
                          → Convert to Task
                        </button>
                      )}
                      {canDelete && (
                        <button type="button" onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete defect "${d.title}"?`)) void apiFetch(`/api/v1/defects/${d.id}`, { method: 'DELETE' }).then(() => setDefects((p) => p.filter((x) => x.id !== d.id))).catch((err) => setError(err instanceof Error ? err.message : 'Delete failed')); }} className="text-[10px] font-bold text-red-500">
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="mt-2 text-sm font-extrabold text-ink dark:text-white">{d.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">By {d.reporter_name}{d.assignee_name ? ` · Assigned: ${d.assignee_name}` : ''}</p>
                  {canEdit && roleActions.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {roleActions.filter((s) => s !== d.status).map((s) => (
                        <button key={s} type="button" onClick={(e) => { e.stopPropagation(); void handleTransition(d.id, s); }} className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold capitalize hover:border-electric dark:border-slate-700">
                          → {s.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {!defects.length && <p className="py-10 text-center text-sm text-slate-400">No defects reported yet.</p>}
            </div>
          </SectionCard>

          {selected && (
            <SectionCard title="Defect details" subtitle={selected.title} action="Close" onAction={() => setSelected(null)}>
              <div className="mt-3 space-y-2 text-xs">
                {selected.expected_behavior && <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-800"><strong>Expected:</strong> {selected.expected_behavior}</div>}
                {selected.actual_behavior && <div className="rounded-lg bg-orange-50 p-2.5 text-orange-800"><strong>Actual:</strong> {selected.actual_behavior}</div>}
                {selected.repro_steps && <div className="rounded-lg bg-slate-50 p-2.5 text-slate-700 dark:bg-slate-800 dark:text-slate-200"><strong>Repro:</strong> {selected.repro_steps}</div>}
              </div>
              <h4 className="mt-5 text-[10px] font-black uppercase tracking-wider text-slate-400">Comments</h4>
              <div className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                {comments.map((c) => (
                  <div key={c.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800">
                    <p className="font-bold">{c.author_name}</p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">{c.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void postComment(e)} className="mt-2 flex gap-2">
                <input value={commentDraft} onChange={(e) => setCommentDraft(e.target.value)} placeholder="Add QA note (@name)…" className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <button type="submit" className="rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-white">Post</button>
              </form>
            </SectionCard>
          )}
        </div>
      </main>
    </Shell>
  );
}
