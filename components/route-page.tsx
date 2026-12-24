'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { Shell, SectionCard } from '@/components/ui';

type RouteItem = { title: string; eyebrow: string; description: string; statLabel: string; cardKey: string };
type ApiRow = {
  id: string;
  name?: string;
  title?: string;
  status: string;
  industry?: string;
  health_score?: number;
  priority?: string;
  assignee?: string;
  due_at?: string;
};

const content: Record<string, RouteItem> = {
  Customers: { title: 'Customers', eyebrow: 'Relationships at a glance', description: 'Keep every customer conversation, opportunity, and next step in one calm workspace.', statLabel: 'Total customers', cardKey: 'customers_crm' },
  Tasks: { title: 'Tasks', eyebrow: 'Make progress visible', description: 'Prioritize work, unblock your team, and keep projects moving without the status meeting.', statLabel: 'Open tasks', cardKey: 'projects_tasks' },
  Finance: { title: 'Finance', eyebrow: 'Know your numbers', description: 'A clear view of cash flow, invoices, and business performance—built for decisions.', statLabel: 'Production data unavailable', cardKey: 'finance' },
  Inventory: { title: 'Inventory', eyebrow: 'Stay ahead of demand', description: 'Track stock levels and supplier signals before they become customer-facing problems.', statLabel: 'Production data unavailable', cardKey: 'inventory' },
  Employees: { title: 'Employees', eyebrow: 'Your people, supported', description: 'See team capacity, celebrate progress, and help people do their best work.', statLabel: 'Production data unavailable', cardKey: 'hr_attendance' },
  'AI Assistant': { title: 'AI Assistant', eyebrow: 'Your intelligent co-pilot', description: 'Ask questions about your business and turn insights into action in seconds.', statLabel: 'Production data unavailable', cardKey: 'ai_assistant' },
  Settings: { title: 'Settings', eyebrow: 'Make ORBYNIX yours', description: 'Manage workspace preferences, permissions, notifications, and integrations.', statLabel: 'Workspace status', cardKey: 'settings' },
};

function nextTaskStatus(status: string): string {
  if (status === 'todo') return 'in_progress';
  if (status === 'in_progress') return 'done';
  if (status === 'blocked') return 'in_progress';
  return 'todo';
}

function nextCustomerStatus(status: string): string {
  if (status === 'active') return 'at_risk';
  if (status === 'at_risk') return 'inactive';
  return 'active';
}

export default function RoutePage({ section }: { section: string }) {
  const { profile, canAccess } = useAuth();
  const item = content[section];
  const isCustomers = section === 'Customers';
  const isTasks = section === 'Tasks';
  const endpoint = isCustomers ? '/api/v1/customers' : isTasks ? '/api/v1/tasks' : null;
  const canCreate = !endpoint || canAccess(item.cardKey, 'create');
  const canEdit = !endpoint || canAccess(item.cardKey, 'edit');
  const canDelete = !endpoint || canAccess(item.cardKey, 'delete');

  const [rows, setRows] = useState<ApiRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [custName, setCustName] = useState('');
  const [custIndustry, setCustIndustry] = useState('Technology');
  const [custStatus, setCustStatus] = useState<'active' | 'at_risk' | 'inactive'>('active');
  const [custHealth, setCustHealth] = useState('85');

  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [taskDue, setTaskDue] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));

  const load = useCallback(async () => {
    if (!endpoint || !profile) return;
    try {
      const payload = await apiFetch<{ items?: ApiRow[] }>(endpoint);
      setRows(payload.items || []);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Production API unavailable');
    }
  }, [endpoint, profile]);

  useEffect(() => {
    if (!endpoint || !profile) return;
    void load();
    const interval = setInterval(() => void load(), 10000);
    return () => clearInterval(interval);
  }, [endpoint, profile, load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!endpoint) return;
    setSubmitting(true);
    setError(null);
    try {
      const body = isCustomers
        ? {
            name: custName.trim(),
            industry: custIndustry.trim() || 'General',
            status: custStatus,
            health_score: Math.max(0, Math.min(100, Number(custHealth) || 80)),
          }
        : {
            title: taskTitle.trim(),
            assignee: taskAssignee.trim() || profile?.display_name || 'Team',
            priority: taskPriority,
            status: 'todo',
            due_at: new Date(`${taskDue}T12:00:00Z`).toISOString(),
          };
      const created = await apiFetch<ApiRow>(endpoint, { method: 'POST', body: JSON.stringify(body) });
      setRows((prev) => (isCustomers ? [created, ...prev] : [...prev, created]));
      setCustName('');
      setTaskTitle('');
      setTaskAssignee('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save record');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCycleStatus(row: ApiRow) {
    if (!endpoint || !canEdit) return;
    const nextStatus = isTasks ? nextTaskStatus(row.status) : nextCustomerStatus(row.status);
    try {
      const updated = await apiFetch<ApiRow>(`${endpoint}/${encodeURIComponent(row.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setRows((prev) => prev.map((r) => (r.id === row.id ? updated : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update status');
    }
  }

  async function handleDelete(row: ApiRow) {
    if (!endpoint || !canDelete) return;
    if (!window.confirm(`Delete "${row.name || row.title}"?`)) return;
    try {
      await apiFetch(`${endpoint}/${encodeURIComponent(row.id)}`, { method: 'DELETE' });
      setRows((prev) => prev.filter((r) => r.id !== row.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete record');
    }
  }

  const stat = useMemo(
    () => (isTasks ? rows.filter((row) => row.status !== 'done').length : rows.length),
    [isTasks, rows],
  );

  return (
    <Shell title={item.title}>
      <main className="mx-auto max-w-[1200px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-electric">{item.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">{item.title}</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">{item.description}</p>
          </div>
          {endpoint && canCreate && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-100"
            >
              {showForm ? 'Cancel' : `+ Add ${isCustomers ? 'customer' : 'task'}`}
            </button>
          )}
        </div>

        {showForm && endpoint && canCreate && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-6 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {isCustomers ? (
                <>
                  <input required value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Customer name" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                  <input value={custIndustry} onChange={(e) => setCustIndustry(e.target.value)} placeholder="Industry" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                  <select value={custStatus} onChange={(e) => setCustStatus(e.target.value as 'active' | 'at_risk' | 'inactive')} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm">
                    <option value="active">Active</option>
                    <option value="at_risk">At risk</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <input type="number" min={0} max={100} value={custHealth} onChange={(e) => setCustHealth(e.target.value)} placeholder="Health %" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                </>
              ) : (
                <>
                  <input required value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                  <input required value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} placeholder="Assignee name" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                  <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high' | 'urgent')} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm">
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                  <input type="date" required value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
                </>
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <button type="submit" disabled={submitting} className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60">
                {submitting ? 'Saving…' : 'Save & sync'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-ink p-5 text-white">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-300">{item.statLabel}</p>
            <p className="mt-4 text-3xl font-black">{endpoint ? stat : '—'}</p>
            <p className="mt-2 text-xs text-emerald-300">{endpoint ? 'Live from Supabase' : 'Not configured'}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Your role</p>
            <p className="mt-4 text-xl font-black capitalize">{(profile?.role || 'Guest').replace('_', ' ')}</p>
            <p className="mt-2 text-xs text-slate-400">Two-layer RBAC enforced.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sync status</p>
            <p className="mt-4 text-xl font-black">{error ? 'Unavailable' : endpoint && profile ? 'Live sync' : 'Pending'}</p>
            <p className="mt-2 text-xs text-slate-400">{error || (endpoint ? 'Auto-refreshes every 10s.' : 'No sample data is shown.')}</p>
          </div>
        </div>

        <SectionCard title={endpoint ? `${section} workspace` : `Recent ${section.toLowerCase()} activity`} subtitle={endpoint ? 'Permissions enforced by Super Admin & corporate role' : 'This module has no production table yet'} className="mt-6">
          <div className="mt-5 space-y-3">
            {rows.length > 0 && endpoint ? (
              rows.map((row, index) => (
                <div key={row.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-blue-50 text-sm font-black text-electric">{index + 1}</span>
                  <div className="min-w-[200px] flex-1">
                    <p className="text-sm font-bold text-ink">{row.name || row.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {isCustomers
                        ? `${row.industry} · Health ${row.health_score}%`
                        : `${row.assignee} · ${row.priority} priority · Due ${row.due_at ? new Date(row.due_at).toLocaleDateString() : '—'}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => void handleCycleStatus(row)}
                    className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-wide disabled:opacity-50 ${
                      row.status === 'done' || row.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700'
                        : row.status === 'at_risk' || row.status === 'blocked'
                          ? 'bg-orange-50 text-orange-700'
                          : 'bg-blue-50 text-electric'
                    }`}
                  >
                    {row.status.replace('_', ' ')}{canEdit ? ' ↻' : ''}
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(row)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-400 hover:border-red-200 hover:text-red-600"
                    >
                      Delete
                    </button>
                  )}
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">
                {error || (endpoint ? 'No production records found.' : 'Connect this module to a production table before showing records.')}
              </div>
            )}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
