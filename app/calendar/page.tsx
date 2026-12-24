'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type CalendarEvent = {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string;
  location?: string | null;
  provider: string;
};

export default function CalendarPage() {
  const { profile, canAccess } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [location, setLocation] = useState('');
  const canCreate = canAccess('calendar', 'create');
  const canDelete = canAccess('calendar', 'delete');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const payload = await apiFetch<{ items: CalendarEvent[] }>('/api/v1/calendar/events');
      setEvents(payload.items || []);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Calendar API unavailable.');
    }
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    void load();
    const interval = setInterval(() => void load(), 15000);
    return () => clearInterval(interval);
  }, [profile, load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const start = new Date(`${date}T${time}:00`);
    const end = new Date(start.getTime() + 30 * 60 * 1000);
    try {
      const created = await apiFetch<CalendarEvent>('/api/v1/calendar/events', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          starts_at: start.toISOString(),
          ends_at: end.toISOString(),
          location: location.trim() || null,
          provider: 'internal',
        }),
      });
      setEvents((prev) => [...prev, created].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
      setTitle('');
      setLocation('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create event');
    }
  }

  async function handleDelete(event: CalendarEvent) {
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    try {
      await apiFetch(`/api/v1/calendar/events/${encodeURIComponent(event.id)}`, { method: 'DELETE' });
      setEvents((prev) => prev.filter((e) => e.id !== event.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete event');
    }
  }

  return (
    <Shell title="Calendar">
      <main className="mx-auto max-w-[1200px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-electric">Time and commitments</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">Calendar</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Shared team events synced live between web and Android.
            </p>
          </div>
          {canCreate && (
            <button type="button" onClick={() => setShowForm((v) => !v)} className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white">
              {showForm ? 'Cancel' : '+ Add event'}
            </button>
          )}
        </div>

        {showForm && canCreate && (
          <form onSubmit={(e) => void handleCreate(e)} className="mt-6 grid gap-3 rounded-2xl border border-blue-100 bg-white p-5 sm:grid-cols-2 lg:grid-cols-5">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm lg:col-span-2" />
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input type="time" required value={time} onChange={(e) => setTime(e.target.value)} className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <div className="flex gap-2">
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Link / room" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
              <button type="submit" className="rounded-xl bg-ink px-4 py-2.5 text-xs font-bold text-white">Add</button>
            </div>
          </form>
        )}

        <SectionCard title="Upcoming events" subtitle="Tenant-scoped production events" className="mt-8">
          <div className="mt-5 space-y-3">
            {error && <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">{error}</div>}
            {events.map((event) => (
              <div key={event.id} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-violet-50 text-center text-[10px] font-black text-violet-600">
                  {new Date(event.starts_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink">{event.title}</p>
                  <p className="mt-1 text-xs text-slate-400">{new Date(event.starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · {event.location || event.provider}</p>
                </div>
                {canDelete && (
                  <button type="button" onClick={() => void handleDelete(event)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-400 hover:text-red-600">
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
