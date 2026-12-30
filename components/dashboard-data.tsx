'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { KpiCard, SectionCard } from '@/components/ui';

type ActionableOverview = {
  metrics: {
    my_open_tasks: number;
    overdue_items: number;
    unread_notifications: number;
    active_defects: number;
    todays_meetings: number;
    customers: number;
  };
  focus_items: { id: string; kind: string; title: string; subtitle: string; href: string }[];
};

export function DashboardData() {
  const { profile, loading: authLoading, isAuthenticated } = useAuth();
  const [data, setData] = useState<ActionableOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const payload = await apiFetch<ActionableOverview>('/api/v1/overview/actionable');
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load overview');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void load();
    const timer = setInterval(() => void load(), 15000);
    return () => clearInterval(timer);
  }, [isAuthenticated, load]);

  if (authLoading) {
    return (
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[1, 2, 3, 4, 5].map((k) => (
          <div key={k} className="h-28 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
        ))}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mt-6 rounded-2xl border border-blue-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-extrabold text-ink dark:text-white">
          Sign in to launch your connected workspace
        </h2>
        <p className="mt-1.5 max-w-xl text-sm text-slate-500">
          One unified platform replacing Slack/Teams, Jira, Google Calendar, and CRM spreadsheets — zero dummy modules, strict multi-tenant security.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/login" className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white">
            Sign in
          </Link>
          <Link href="/signup" className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-ink dark:border-slate-700 dark:text-white">
            Create company workspace
          </Link>
        </div>
      </div>
    );
  }

  const m = data?.metrics;
  const fmt = (n: number | undefined) => (typeof n === 'number' ? String(n) : '—');

  return (
    <>
      {error && (
        <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs font-bold text-orange-700">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Link href="/tasks"><KpiCard label="My open tasks" value={fmt(m?.my_open_tasks)} change="Assigned" note="View & update →" /></Link>
        <Link href="/tasks"><KpiCard label="Overdue" value={fmt(m?.overdue_items)} change={m?.overdue_items ? 'Urgent' : 'Clear'} note="Past due date" accent="orange" /></Link>
        <Link href="/inbox"><KpiCard label="Unread alerts" value={fmt(m?.unread_notifications)} change="Inbox" note="@Mentions & updates" accent="purple" /></Link>
        <Link href="/defects"><KpiCard label="Active defects" value={fmt(m?.active_defects)} change="QA" note="Open & in-progress" accent="orange" /></Link>
        <Link href="/calendar"><KpiCard label="Today's meetings" value={fmt(m?.todays_meetings)} change="Schedule" note="Shared calendar" accent="green" /></Link>
      </div>

      <SectionCard
        title="My Focus Today"
        subtitle={`Scoped to ${profile?.display_name} (${(profile?.role || 'member').replace('_', ' ')}) — click any item to act`}
        className="mt-6"
      >
        <div className="mt-4 space-y-2.5">
          {data?.focus_items && data.focus_items.length > 0 ? (
            data.focus_items.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition hover:border-electric dark:border-slate-800 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`rounded-lg px-2 py-1 text-[10px] font-black uppercase ${
                      item.kind === 'defect'
                        ? 'bg-orange-50 text-orange-700'
                        : item.kind === 'event'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-blue-50 text-electric'
                    }`}
                  >
                    {item.kind}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink dark:text-white">{item.title}</p>
                    <p className="text-xs text-slate-400">{item.subtitle}</p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold text-electric">Act →</span>
              </Link>
            ))
          ) : (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center dark:border-slate-800">
              <p className="text-sm font-bold text-ink dark:text-white">Your queue is clear!</p>
              <p className="mt-1 text-xs text-slate-400">
                Create a task, report a defect, or load opt-in sample data in Settings.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link href="/tasks" className="rounded-lg bg-electric px-3.5 py-2 text-xs font-bold text-white">
                  Create task
                </Link>
                <Link href="/settings" className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  Workspace settings
                </Link>
              </div>
            </div>
          )}
        </div>
      </SectionCard>
    </>
  );
}
