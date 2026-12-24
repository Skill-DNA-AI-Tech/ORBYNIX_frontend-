'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { KpiCard, SectionCard } from '@/components/ui';

type OverviewPayload = {
  metrics?: {
    customers?: number;
    active_customers?: number;
    open_tasks?: number;
    at_risk_customers?: number;
  };
  focus?: string[];
};

export function DashboardData() {
  const { profile, loading: authLoading, isAuthenticated } = useAuth();
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await apiFetch<OverviewPayload>('/api/v1/overview');
      setOverview(data);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach workspace API');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void load();
    const interval = setInterval(() => void load(), 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated, load]);

  if (authLoading) {
    return <p className="mt-6 text-sm text-slate-400">Loading workspace…</p>;
  }

  if (!isAuthenticated) {
    return (
      <div className="mt-6 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <p className="text-base font-extrabold text-ink">Sign in to access live workspace data</p>
        <p className="mt-1 text-sm text-slate-500">
          All ORBYNIX modules are protected by Supabase JWT authentication and company-level RBAC.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/login" className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white">
            Sign in
          </Link>
          <Link href="/signup" className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-ink">
            Create company workspace
          </Link>
        </div>
      </div>
    );
  }

  const metrics = overview?.metrics;
  const enabledCards = (profile?.allowed_cards || [])
    .filter((c) => c.is_enabled && c.can_view && c.key !== 'overview')
    .sort((a, b) => a.sort_order - b.sort_order);

  const fmt = (v: number | undefined) => (typeof v === 'number' ? v.toLocaleString('en-US') : '—');

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em] ${
            error ? 'bg-orange-50 text-orange-700' : 'bg-emerald-50 text-emerald-700'
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${error ? 'bg-orange-500' : 'bg-emerald-500'}`} />
          {error ? 'Sync issue' : 'Authenticated live sync'}
        </span>
        {profile?.company_name && (
          <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-black uppercase text-electric">
            {profile.company_name} · {profile.business_model.replace('_', ' ')}
          </span>
        )}
        {lastUpdated && (
          <span className="text-[10px] font-semibold text-slate-400">
            Synced {lastUpdated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}
          </span>
        )}
        {error && <span className="text-[10px] font-semibold text-orange-600">{error}</span>}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total customers" value={fmt(metrics?.customers)} change="Live" note="Scoped to your company" />
        <KpiCard label="Active accounts" value={fmt(metrics?.active_customers)} change="Healthy" note="From /api/v1/overview" accent="green" />
        <KpiCard label="Open tasks" value={fmt(metrics?.open_tasks)} change="Actionable" note="Auto-syncs every 15s" accent="purple" />
        <KpiCard label="At-risk accounts" value={fmt(metrics?.at_risk_customers)} change={metrics?.at_risk_customers ? 'Needs review' : 'Clear'} note="Flagged in Supabase" accent="orange" />
      </div>

      {enabledCards.length > 0 && (
        <SectionCard
          title="Enabled workspace cards"
          subtitle="Controlled dynamically by Platform Super Admin — no rebuild needed"
          className="mt-6"
        >
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {enabledCards.map((card) => (
              <Link
                key={card.key}
                href={card.route_web}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-4 transition hover:border-electric/50 hover:bg-white"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-ink">{card.title}</p>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase text-electric">
                    {card.category}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-500">{card.description}</p>
                <p className="mt-3 text-[10px] font-bold uppercase tracking-wide text-slate-400">
                  {[
                    card.can_view ? 'View' : '',
                    card.can_create ? 'Create' : '',
                    card.can_edit ? 'Edit' : '',
                    card.can_delete ? 'Delete' : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </Link>
            ))}
          </div>
        </SectionCard>
      )}

      {overview?.focus && overview.focus.length > 0 && (
        <SectionCard title="Priority focus" subtitle="Top open tasks synced in real time" className="mt-6">
          <div className="mt-4 space-y-2.5">
            {overview.focus.map((item, idx) => (
              <Link
                key={`${item}-${idx}`}
                href="/tasks"
                className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm font-semibold text-ink hover:border-electric/40"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-black text-electric">
                  {idx + 1}
                </span>
                <span className="flex-1">{item}</span>
                <span className="text-xs font-bold text-electric">Open →</span>
              </Link>
            ))}
          </div>
        </SectionCard>
      )}
    </>
  );
}
