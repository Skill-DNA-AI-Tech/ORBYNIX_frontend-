'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { API_BASE_URL, apiFetch, apiFetchText, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type FeedItem = {
  id: string;
  layer: 'event' | 'task' | 'defect' | 'crm';
  title: string;
  starts_at: string;
  ends_at: string;
  location?: string | null;
  meeting_url?: string | null;
  href: string;
};

const LAYER_STYLES: Record<FeedItem['layer'], string> = {
  event: 'bg-violet-50 text-violet-700',
  task: 'bg-blue-50 text-electric',
  defect: 'bg-orange-50 text-orange-700',
  crm: 'bg-emerald-50 text-emerald-700',
};

export default function CalendarPage() {
  const { profile, canAccess } = useAuth();
  const [view, setView] = useState<'agenda' | 'month'>('agenda');
  const [items, setItems] = useState<FeedItem[]>([]);
  const [layers, setLayers] = useState<Record<string, boolean>>({ event: true, task: true, defect: true, crm: true });
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);

  const canCreate = canAccess('calendar', 'create');
  const canDelete = canAccess('calendar', 'delete');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const res = await apiFetch<{ items: FeedItem[] }>('/api/v1/calendar/feed');
      setItems(res.items || []);
      setError(null);
    } catch {
      const fallback = await apiFetch<{ items: { id: string; title: string; starts_at: string; ends_at: string; location?: string }[] }>('/api/v1/calendar/events');
      setItems((fallback.items || []).map((e) => ({ ...e, layer: 'event', href: '/calendar' })));
    }
  }, [profile]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 15000);
    return () => clearInterval(timer);
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setError(null);
    try {
      const start = new Date(`${date}T${time}:00`);
      const end = new Date(start.getTime() + 30 * 60 * 1000);
      const meeting = await apiFetch<{ meeting_url: string }>('/api/v1/meetings/instant', { method: 'POST' });
      await apiFetch('/api/v1/calendar/events', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          location: location.trim() || 'Online meeting',
          meeting_url: meeting.meeting_url,
          provider: 'internal',
        }),
      });
      setTitle('');
      setLocation('');
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create event');
    }
  }

  async function handleRsvp(eventId: string, status: 'going' | 'maybe' | 'declined') {
    await apiFetch(`/api/v1/calendar/events/${eventId}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ rsvp_status: status }),
    }).catch((err) => setError(err instanceof Error ? err.message : 'RSVP failed'));
  }

  async function handleDelete(eventId: string) {
    if (!window.confirm('Delete this event?')) return;
    try {
      await apiFetch(`/api/v1/calendar/events/${eventId}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i.id !== eventId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event');
    }
  }

  async function handleExportIcs() {
    if (!API_BASE_URL) return;
    try {
      const text = await apiFetchText('/api/v1/calendar/export.ics');
      if (!text) return;
      const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'orbynix-calendar.ics';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not export calendar');
    }
  }

  const visible = items.filter((i) => layers[i.layer]);

  return (
    <Shell title="Calendar">
      <main className="mx-auto max-w-[1280px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Unified team schedule</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Shared Calendar</h1>
            <p className="mt-1 text-sm text-slate-400">Events, task deadlines, QA target dates, and CRM follow-ups together.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setView(view === 'agenda' ? 'month' : 'agenda')} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900">
              View: {view === 'agenda' ? 'Month grid' : 'Agenda'}
            </button>
            <button type="button" onClick={() => void handleExportIcs()} className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900">
              Export .ics
            </button>
            {canCreate && (
              <button type="button" onClick={() => setShowForm((v) => !v)} className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
                {showForm ? 'Cancel' : '+ New event'}
              </button>
            )}
          </div>
        </div>

        {/* Layer overlay toggles */}
        <div className="mt-5 flex flex-wrap gap-2">
          {([['event', 'Team Events'], ['task', 'Task Deadlines'], ['defect', 'QA Targets'], ['crm', 'CRM Follow-ups']] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
              className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${layers[key] ? LAYER_STYLES[key] : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}
            >
              {layers[key] ? '✓ ' : ''}{label}
            </button>
          ))}
        </div>

        {showForm && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-5 grid gap-3 rounded-2xl border border-blue-100 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-900">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm lg:col-span-2 dark:border-slate-700 dark:bg-slate-800" />
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <div className="flex gap-2">
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Optional room" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <button type="submit" className="rounded-xl bg-ink px-4 py-2 text-xs font-bold text-white">Save</button>
            </div>
          </form>
        )}

        {error && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">{error}</div>}

        <SectionCard title={view === 'agenda' ? `Schedule (${visible.length})` : 'Monthly overview'} className="mt-6">
          <div className={view === 'month' ? 'mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4' : 'mt-4 space-y-2.5'}>
            {visible.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-4 dark:border-slate-800">
                <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl text-center text-[10px] font-black ${LAYER_STYLES[item.layer]}`}>
                  {new Date(item.starts_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </div>
                <div className="min-w-[160px] flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${LAYER_STYLES[item.layer]}`}>{item.layer}</span>
                    <Link href={item.href} className="truncate text-sm font-bold text-ink hover:text-electric dark:text-white">{item.title}</Link>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {new Date(item.starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    {item.location ? ` · ${item.location}` : ''}
                    {item.meeting_url && (
                      <>
                        {' · '}
                        <a href={item.meeting_url} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-600 hover:underline">
                          Join call →
                        </a>
                      </>
                    )}
                  </p>
                </div>
                {item.layer === 'event' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['going', 'maybe', 'declined'] as const).map((r) => (
                      <button key={r} type="button" onClick={() => void handleRsvp(item.id, r)} className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold capitalize text-slate-500 hover:border-electric hover:text-electric dark:border-slate-700">
                        {r}
                      </button>
                    ))}
                    {canDelete && (
                      <button type="button" onClick={() => void handleDelete(item.id)} className="rounded-lg px-2 py-1 text-[10px] font-bold text-red-500">Delete</button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {!visible.length && <p className="py-10 text-center text-sm text-slate-400">No schedule items match the selected layers.</p>}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
