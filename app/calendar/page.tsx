'use client';

import { useEffect, useState } from 'react';
import { SectionCard, Shell } from '@/components/ui';

const API = (process.env.VITE_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');
type Event = { id: string; title: string; starts_at: string; ends_at: string; location?: string; provider: string };

export default function CalendarPage() {
  const [events, setEvents] = useState<Event[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!API) { setError('Production API URL is not configured.'); return; }
    const controller = new AbortController();
    fetch(`${API}/api/v1/calendar/events`, { signal: controller.signal, cache: 'no-store' }).then((r) => r.ok ? r.json() : Promise.reject(new Error(`Calendar returned ${r.status}`))).then((payload) => setEvents(payload.items || [])).catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Calendar API unavailable.'); });
    return () => controller.abort();
  }, []);
  return <Shell title="Calendar"><main className="mx-auto max-w-[1200px] p-5 sm:p-8"><p className="text-sm font-bold text-electric">Time and commitments</p><h1 className="mt-2 text-3xl font-black tracking-tight">Calendar</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">One view for internal events and future Google Calendar or Microsoft 365 connections.</p><SectionCard title="Upcoming events" subtitle="Tenant-scoped production events" className="mt-8"><div className="mt-5 space-y-3">{error && <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">{error}</div>}{events.length ? events.map((event) => <div key={event.id} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4"><div className="grid h-12 w-12 place-items-center rounded-xl bg-violet-50 text-center text-[10px] font-black text-violet-600">{new Date(event.starts_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</div><div className="flex-1"><p className="text-sm font-bold text-ink">{event.title}</p><p className="mt-1 text-xs text-slate-400">{new Date(event.starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {event.location || event.provider}</p></div></div>) : !error && <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">No production calendar events found. Connect a calendar from Workspace.</div>}</div></SectionCard></main></Shell>;
}
