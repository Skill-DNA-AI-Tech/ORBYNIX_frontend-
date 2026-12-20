'use client';

import { useEffect, useMemo, useState } from 'react';
import { Shell, SectionCard } from '@/components/ui';

type RouteItem = { title: string; eyebrow: string; description: string; statLabel: string };
type ApiRow = { id: string; name?: string; title?: string; status: string; industry?: string; health_score?: number; priority?: string; assignee?: string; due_at?: string };

const content: Record<string, RouteItem> = {
  Customers: { title: 'Customers', eyebrow: 'Relationships at a glance', description: 'Keep every customer conversation, opportunity, and next step in one calm workspace.', statLabel: 'Total customers' },
  Tasks: { title: 'Tasks', eyebrow: 'Make progress visible', description: 'Prioritize work, unblock your team, and keep projects moving without the status meeting.', statLabel: 'Open tasks' },
  Finance: { title: 'Finance', eyebrow: 'Know your numbers', description: 'A clear view of cash flow, invoices, and business performance—built for decisions.', statLabel: 'Production data unavailable' },
  Inventory: { title: 'Inventory', eyebrow: 'Stay ahead of demand', description: 'Track stock levels and supplier signals before they become customer-facing problems.', statLabel: 'Production data unavailable' },
  Employees: { title: 'Employees', eyebrow: 'Your people, supported', description: 'See team capacity, celebrate progress, and help people do their best work.', statLabel: 'Production data unavailable' },
  'AI Assistant': { title: 'AI Assistant', eyebrow: 'Your intelligent co-pilot', description: 'Ask questions about your business and turn insights into action in seconds.', statLabel: 'Production data unavailable' },
  Settings: { title: 'Settings', eyebrow: 'Make ORBYNIX yours', description: 'Manage workspace preferences, permissions, notifications, and integrations.', statLabel: 'Workspace status' },
};

const API_BASE_URL = process.env.VITE_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '';

function formatRow(section: string, row: ApiRow) {
  if (section === 'Customers') return `${row.name} · ${row.industry} · Health ${row.health_score}% · ${row.status}`;
  return `${row.title} · ${row.assignee} · ${row.priority} priority · Due ${row.due_at ? new Date(row.due_at).toLocaleDateString() : '—'}`;
}

export default function RoutePage({ section }: { section: string }) {
  const item = content[section];
  const endpoint = section === 'Customers' ? '/api/v1/customers' : section === 'Tasks' ? '/api/v1/tasks' : null;
  const [rows, setRows] = useState<ApiRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!endpoint || !API_BASE_URL) return;
    const controller = new AbortController();
    fetch(`${API_BASE_URL.replace(/\/+$/, '')}${endpoint}`, { cache: 'no-store', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Production API returned ${response.status}`);
        return response.json() as Promise<{ items?: ApiRow[] }>;
      })
      .then((payload) => setRows(payload.items || []))
      .catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Production API unavailable'); });
    return () => controller.abort();
  }, [endpoint]);

  const stat = useMemo(() => endpoint === '/api/v1/tasks' ? rows.filter((row) => row.status !== 'done').length : rows.length, [endpoint, rows]);
  const liveRows = endpoint ? rows : [];
  return <Shell title={item.title}><main className="mx-auto max-w-[1200px] p-5 sm:p-8"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-sm font-bold text-electric">{item.eyebrow}</p><h1 className="mt-2 text-3xl font-black tracking-tight">{item.title}</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">{item.description}</p></div><button className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-100">+ Add new</button></div><div className="mt-8 grid gap-4 md:grid-cols-3"><div className="rounded-2xl bg-ink p-5 text-white"><p className="text-xs font-bold uppercase tracking-wider text-slate-300">{item.statLabel}</p><p className="mt-4 text-3xl font-black">{endpoint ? stat : '—'}</p><p className="mt-2 text-xs text-emerald-300">{endpoint ? 'Live from Supabase' : 'Not configured'}</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Data source</p><p className="mt-4 text-xl font-black">Supabase</p><p className="mt-2 text-xs text-slate-400">Tenant-scoped production records.</p></div><div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Sync status</p><p className="mt-4 text-xl font-black">{error ? 'Unavailable' : endpoint ? 'Live' : 'Pending'}</p><p className="mt-2 text-xs text-slate-400">{error || 'No sample data is shown.'}</p></div></div><SectionCard title={`Recent ${section.toLowerCase()} activity`} subtitle={endpoint ? 'Live records from your Supabase workspace' : 'This module has no production table yet'} action="View all" className="mt-6"><div className="mt-5 space-y-3">{liveRows.length ? liveRows.map((row, index) => <div key={row.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-4"><span className="grid h-8 w-8 place-items-center rounded-lg bg-blue-50 text-sm font-black text-electric">{index + 1}</span><span className="flex-1 text-sm font-semibold text-slate-600">{formatRow(section, row)}</span><span className="text-slate-300">→</span></div>) : <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-400">{error || (endpoint ? 'No production records found.' : 'Connect this module to a production table before showing records.')}</div>}</div></SectionCard><p className="mt-8 text-center text-[10px] font-semibold uppercase tracking-[.18em] text-slate-300">Production workspace · No demo records</p></main></Shell>;
}
