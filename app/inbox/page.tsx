'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  actor_name?: string | null;
  link_web: string;
  is_read: boolean;
  created_at: string;
};

export default function InboxPage() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch<{ items: NotificationRow[] }>('/api/v1/notifications');
      setItems(data.items || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 12000);
    return () => clearInterval(timer);
  }, [load]);

  const visible = filter === 'unread' ? items.filter((n) => !n.is_read) : items;

  async function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await apiFetch(`/api/v1/notifications/${id}/read`, { method: 'POST' }).catch(() => load());
  }

  async function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await apiFetch('/api/v1/notifications/read-all', { method: 'POST' }).catch(() => load());
  }

  return (
    <Shell title="Inbox">
      <main className="mx-auto max-w-[1000px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Unified notifications</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Inbox</h1>
            <p className="mt-1 text-sm text-slate-400">
              All @mentions, assignments, QA transitions, and meeting invites in one live feed.
            </p>
          </div>
          {items.some((n) => !n.is_read) && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-ink hover:border-electric dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="mt-5 flex gap-2">
          {(['all', 'unread'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-xl px-4 py-2 text-xs font-bold capitalize ${
                filter === tab
                  ? 'bg-ink text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab} {tab === 'unread' ? `(${items.filter((i) => !i.is_read).length})` : `(${items.length})`}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs font-bold text-orange-700">
            {error}
          </div>
        )}

        <SectionCard title="Activity feed" className="mt-6">
          <div className="mt-4 space-y-2.5">
            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((k) => (
                  <div key={k} className="h-16 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />
                ))}
              </div>
            ) : visible.length ? (
              visible.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                    n.is_read
                      ? 'border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900'
                      : 'border-blue-100 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30'
                  }`}
                >
                  <div className="min-w-[220px] flex-1">
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="h-2 w-2 rounded-full bg-electric" />}
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-300">
                        {n.type.replace('_', ' ')}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {new Date(n.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-ink dark:text-white">{n.title}</p>
                    {n.body && <p className="mt-0.5 text-xs text-slate-500">{n.body}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={n.link_web || '/'}
                      onClick={() => void (!n.is_read && markRead(n.id))}
                      className="rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Open →
                    </Link>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => void markRead(n.id)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-500 dark:border-slate-700"
                      >
                        Read
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-sm text-slate-400 dark:border-slate-800">
                {isAuthenticated
                  ? 'No notifications yet. Mention teammates with @name on tasks, defects, or chat!'
                  : 'Sign in to view your notifications.'}
              </div>
            )}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
