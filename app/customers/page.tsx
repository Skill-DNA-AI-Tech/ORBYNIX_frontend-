'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Customer = {
  id: string;
  name: string;
  industry: string;
  status: 'lead' | 'qualified' | 'active' | 'at_risk' | 'churned' | 'inactive';
  health_score: number;
};

type WorkspaceView = {
  contacts: { id: string; name: string; email?: string; title?: string }[];
  notes: { id: string; author_name: string; kind: string; body: string; created_at: string }[];
  tasks: { id: string; title: string; status: string }[];
  defects: { id: string; title: string; severity: string; status: string }[];
  events: { id: string; title: string; starts_at: string }[];
  computed_health_score: number;
  health_factors: { open_high_defects: number; overdue_tasks: number; recent_notes: number };
};

const PIPELINE = ['lead', 'qualified', 'active', 'at_risk', 'churned'] as const;

export default function CustomersPage() {
  const { profile, canAccess } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceView | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Technology');
  const [status, setStatus] = useState<Customer['status']>('lead');
  const [followUp, setFollowUp] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const canCreate = canAccess('customers_crm', 'create');
  const canEdit = canAccess('customers_crm', 'edit');
  const canDelete = canAccess('customers_crm', 'delete');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const res = await apiFetch<{ items: Customer[] }>('/api/v1/customers');
      setCustomers(res.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load customers');
    }
  }, [profile]);

  const loadWorkspace = useCallback(async (id: string) => {
    try {
      const ws = await apiFetch<WorkspaceView>(`/api/v1/customers/${id}/workspace`);
      setWorkspace(ws);
    } catch {
      setWorkspace(null);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (selected) void loadWorkspace(selected.id);
  }, [selected, loadWorkspace]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<Customer>('/api/v1/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          industry: industry.trim() || 'General',
          status,
          health_score: 90,
          next_follow_up_at: followUp ? new Date(`${followUp}T10:00:00Z`).toISOString() : null,
        }),
      });
      setCustomers((prev) => [created, ...prev]);
      setName('');
      setFollowUp('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  }

  async function updateStage(c: Customer, next: Customer['status']) {
    try {
      const updated = await apiFetch<Customer>(`/api/v1/customers/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setCustomers((prev) => prev.map((x) => (x.id === c.id ? updated : x)));
      if (selected?.id === c.id) setSelected(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stage update failed');
    }
  }

  async function addNote(e: FormEvent) {
    e.preventDefault();
    if (!selected || !noteBody.trim()) return;
    try {
      await apiFetch(`/api/v1/customers/${selected.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ kind: 'note', body: noteBody.trim() }),
      });
      setNoteBody('');
      await loadWorkspace(selected.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add note');
    }
  }

  async function addContact(e: FormEvent) {
    e.preventDefault();
    if (!selected || !contactName.trim()) return;
    try {
      await apiFetch(`/api/v1/customers/${selected.id}/contacts`, {
        method: 'POST',
        body: JSON.stringify({ name: contactName.trim(), email: contactEmail.trim() || null }),
      });
      setContactName('');
      setContactEmail('');
      await loadWorkspace(selected.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add contact');
    }
  }

  return (
    <Shell title="Customers">
      <main className="mx-auto max-w-[1380px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Lightweight CRM</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Customers & Pipeline</h1>
            <p className="mt-1 text-sm text-slate-400">
              Pipeline stages, rule-driven health scores, contacts, notes, and linked tasks/bugs.
            </p>
          </div>
          {canCreate && (
            <button type="button" onClick={() => setShowForm((v) => !v)} className="rounded-xl bg-electric px-4 py-2.5 text-xs font-bold text-white">
              {showForm ? 'Cancel' : '+ Add account'}
            </button>
          )}
        </div>

        {showForm && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-5 grid gap-3 rounded-2xl border border-blue-100 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
            <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Account name" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <select value={status} onChange={(e) => setStatus(e.target.value as Customer['status'])} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              {PIPELINE.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
            </select>
            <input type="date" value={followUp} onChange={(e) => setFollowUp(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">Save account</button>
          </form>
        )}

        {error && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">{error}</div>}

        <div className={`mt-6 grid gap-6 ${selected ? 'lg:grid-cols-[1fr_400px]' : ''}`}>
          <SectionCard title={`Accounts (${customers.length})`}>
            <div className="mt-4 space-y-2.5">
              {customers.map((c) => (
                <div key={c.id} onClick={() => setSelected(c)} className="flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 hover:border-electric dark:border-slate-800">
                  <div>
                    <p className="text-sm font-extrabold text-ink dark:text-white">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.industry} · Health {c.health_score}%</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      disabled={!canEdit}
                      value={c.status}
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) => void updateStage(c, e.target.value as Customer['status'])}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold capitalize dark:border-slate-700 dark:bg-slate-800"
                    >
                      {PIPELINE.map((st) => <option key={st} value={st}>{st.replace('_', ' ')}</option>)}
                    </select>
                    {canDelete && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); if (window.confirm(`Delete ${c.name}?`)) void apiFetch(`/api/v1/customers/${c.id}`, { method: 'DELETE' }).then(() => { setCustomers((p) => p.filter((x) => x.id !== c.id)); if (selected?.id === c.id) setSelected(null); }).catch((err) => setError(err instanceof Error ? err.message : 'Delete failed')); }} className="text-xs font-bold text-red-500">
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!customers.length && <p className="py-10 text-center text-sm text-slate-400">No customer accounts yet.</p>}
            </div>
          </SectionCard>

          {selected && (
            <SectionCard title={selected.name} subtitle="Connected workspace & health breakdown" action="Close" onAction={() => setSelected(null)}>
              {workspace && (
                <div className="mt-4 space-y-5 text-xs">
                  <div className="rounded-xl bg-ink p-4 text-white">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">Rule-driven health score</p>
                    <p className="mt-1 text-3xl font-black">{workspace.computed_health_score}%</p>
                    <p className="mt-1 text-[11px] text-slate-300">
                      {workspace.health_factors.open_high_defects} high/critical bugs · {workspace.health_factors.overdue_tasks} overdue tasks · {workspace.health_factors.recent_notes} notes
                    </p>
                  </div>

                  <div>
                    <h4 className="font-black uppercase tracking-wider text-slate-400">Contacts ({workspace.contacts.length})</h4>
                    <div className="mt-2 space-y-1.5">
                      {workspace.contacts.map((ct) => (
                        <div key={ct.id} className="rounded-lg border border-slate-100 p-2 dark:border-slate-800">
                          <span className="font-bold">{ct.name}</span> {ct.email ? `· ${ct.email}` : ''}
                        </div>
                      ))}
                    </div>
                    <form onSubmit={(e) => void addContact(e)} className="mt-2 flex gap-1.5">
                      <input value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Name" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                      <input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} placeholder="Email" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                      <button type="submit" className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-bold dark:bg-slate-800">+</button>
                    </form>
                  </div>

                  <div>
                    <h4 className="font-black uppercase tracking-wider text-slate-400">Interaction Notes ({workspace.notes.length})</h4>
                    <div className="mt-2 max-h-40 space-y-1.5 overflow-y-auto">
                      {workspace.notes.map((n) => (
                        <div key={n.id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800">
                          <p className="font-bold">{n.author_name}</p>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-300">{n.body}</p>
                        </div>
                      ))}
                    </div>
                    <form onSubmit={(e) => void addNote(e)} className="mt-2 flex gap-1.5">
                      <input value={noteBody} onChange={(e) => setNoteBody(e.target.value)} placeholder="Log call, meeting, or note…" className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                      <button type="submit" className="rounded-lg bg-electric px-3 py-1.5 font-bold text-white">Add</button>
                    </form>
                  </div>

                  <p className="text-[11px] text-slate-400">
                    Linked: {workspace.tasks.length} tasks · {workspace.defects.length} defects · {workspace.events.length} events
                  </p>
                </div>
              )}
            </SectionCard>
          )}
        </div>
      </main>
    </Shell>
  );
}
