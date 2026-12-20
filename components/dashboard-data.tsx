'use client';

import { useEffect, useMemo, useState } from 'react';
import { KpiCard } from '@/components/ui';

export type DashboardApiData = {
  health: unknown | null;
  overview: unknown | null;
  customers: unknown | null;
  tasks: unknown | null;
};

type DashboardState = {
  data: DashboardApiData;
  loading: boolean;
  error: string | null;
  live: boolean;
};

const API_BASE_URL = process.env.VITE_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '';

function apiUrl(path: string) {
  return `${API_BASE_URL.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;
}

async function fetchJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(apiUrl(path), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }

  return response.json() as Promise<unknown>;
}

export function useDashboardData(): DashboardState {
  const [state, setState] = useState<DashboardState>({
    data: { health: null, overview: null, customers: null, tasks: null },
    loading: Boolean(API_BASE_URL),
    error: null,
    live: false,
  });

  useEffect(() => {
    if (!API_BASE_URL) {
      setState((current) => ({ ...current, loading: false, error: 'Production API URL is not configured.' }));
      return;
    }

    const controller = new AbortController();
    let active = true;

    async function load() {
      const paths = ['/health', '/api/v1/overview', '/api/v1/customers', '/api/v1/tasks'] as const;
      const results = await Promise.allSettled(paths.map((path) => fetchJson(path, controller.signal)));
      if (!active) return;

      const [health, overview, customers, tasks] = results;
      const failures = results.filter((result): result is PromiseRejectedResult => result.status === 'rejected');
      const data: DashboardApiData = {
        health: health.status === 'fulfilled' ? health.value : null,
        overview: overview.status === 'fulfilled' ? overview.value : null,
        customers: customers.status === 'fulfilled' ? customers.value : null,
        tasks: tasks.status === 'fulfilled' ? tasks.value : null,
      };

      setState({
        data,
        loading: false,
        error: failures.length ? `Live API unavailable for ${failures.length} endpoint${failures.length === 1 ? '' : 's'}.` : null,
        live: health.status === 'fulfilled',
      });
    }

    void load().catch((error: unknown) => {
      if (!active || controller.signal.aborted) return;
      setState({
        data: { health: null, overview: null, customers: null, tasks: null },
        loading: false,
        error: error instanceof Error ? error.message : 'Unable to reach the API.',
        live: false,
      });
    });

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return state;
}

export function ApiStatusBadge({ loading, live, error }: Pick<DashboardState, 'loading' | 'live' | 'error'>) {
  const label = loading ? 'Connecting…' : live ? 'Live API' : 'API unavailable';
  const classes = loading || live ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500';

  return (
    <div className="flex flex-wrap items-center gap-2" aria-live="polite">
      <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[10px] font-black uppercase tracking-[.12em] ${classes}`}>
        <span className={`h-1.5 w-1.5 rounded-full ${loading || live ? 'bg-emerald-500' : 'bg-slate-400'}`} />
        {label}
      </span>
      {error && <span className="text-[10px] font-semibold text-orange-600">{error}</span>}
    </div>
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function firstNumber(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value.replace(/[$,]/g, '')))) return Number(value.replace(/[$,]/g, ''));
  }
  return null;
}

function collectionCount(value: unknown) {
  if (Array.isArray(value)) return value.length;
  const record = asRecord(value);
  return firstNumber(record.total, record.count, record.total_count, record.totalCount, Array.isArray(record.data) ? record.data.length : null);
}

function money(value: number | null) {
  return value === null ? '—' : `$${Math.round(value).toLocaleString('en-US')}`;
}

function number(value: number | null) {
  return value === null ? '—' : Math.round(value).toLocaleString('en-US');
}

export function DashboardKpis({ state }: { state: DashboardState }) {
  const values = useMemo(() => {
    const overview = asRecord(state.data.overview);
    const nested = asRecord(overview.data);
    const source = { ...nested, ...overview, ...asRecord(overview.metrics) };
    const revenue = firstNumber(source.total_revenue, source.totalRevenue, source.revenue, source.monthly_revenue, source.monthlyRevenue);
    const profit = firstNumber(source.net_profit, source.netProfit, source.profit);
    const customers = firstNumber(source.new_customers, source.newCustomers) ?? collectionCount(state.data.customers);
    const tasks = firstNumber(source.open_tasks, source.openTasks) ?? collectionCount(state.data.tasks);
    return { revenue, profit, customers, tasks };
  }, [state.data]);

  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard label="Total revenue" value={money(values.revenue)} change={values.revenue === null ? 'Not configured' : 'Live'} note={values.revenue === null ? 'No revenue metric is provided by the production API' : 'From /api/v1/overview'} />
      <KpiCard label="Net profit" value={money(values.profit)} change={values.profit === null ? 'Not configured' : 'Live'} note={values.profit === null ? 'No profit metric is provided by the production API' : 'From /api/v1/overview'} accent="green" />
      <KpiCard label="Open tasks" value={number(values.tasks)} change={values.tasks === null ? 'Unavailable' : 'Live'} note={values.tasks === null ? 'Waiting for production API data' : 'From /api/v1/overview'} accent="purple" />
      <KpiCard label="Total customers" value={number(values.customers)} change={values.customers === null ? 'Unavailable' : 'Live'} note={values.customers === null ? 'Waiting for production API data' : 'From /api/v1/overview'} accent="orange" />
    </div>
  );
}

export function DashboardData() {
  const state = useDashboardData();
  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-3">
        <ApiStatusBadge loading={state.loading} live={state.live} error={state.error} />
        {state.loading && <span className="text-[10px] font-semibold text-slate-400">Loading workspace data…</span>}
      </div>
      <DashboardKpis state={state} />
    </>
  );
}
