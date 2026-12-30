'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';

type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string;
  link_web: string;
  is_read: boolean;
  created_at: string;
};

export function NotificationsBell() {
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await apiFetch<{ items: NotificationRow[]; unread_count: number }>('/api/v1/notifications');
      setItems(data.items || []);
      setUnread(data.unread_count || 0);
    } catch {
      // Quiet fail while migration applies
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void load();
    const timer = setInterval(() => void load(), 15000);
    return () => clearInterval(timer);
  }, [isAuthenticated, load]);

  if (!isAuthenticated) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-sm text-slate-600 hover:border-electric dark:border-slate-700 dark:text-slate-300"
      >
        🔔
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-[16px] place-items-center rounded-full bg-electric px-1 text-[9px] font-black text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <span className="text-xs font-extrabold text-ink dark:text-white">
              Notifications ({unread})
            </span>
            <button
              type="button"
              onClick={() =>
                void apiFetch('/api/v1/notifications/read-all', { method: 'POST' }).then(() => load())
              }
              className="text-[11px] font-bold text-electric hover:underline"
            >
              Mark all read
            </button>
          </div>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {items.length ? (
              items.slice(0, 8).map((n) => (
                <Link
                  key={n.id}
                  href={n.link_web || '/inbox'}
                  onClick={() => {
                    setOpen(false);
                    if (!n.is_read) {
                      void apiFetch(`/api/v1/notifications/${n.id}/read`, { method: 'POST' }).then(() => load());
                    }
                  }}
                  className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 ${
                    n.is_read ? '' : 'bg-blue-50/50 dark:bg-blue-950/30'
                  }`}
                >
                  <p className="text-xs font-bold text-ink dark:text-white">{n.title}</p>
                  {n.body && <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">{n.body}</p>}
                </Link>
              ))
            ) : (
              <p className="px-4 py-8 text-center text-xs text-slate-400">You&apos;re all caught up.</p>
            )}
          </div>
          <Link
            href="/inbox"
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 bg-slate-50 py-2.5 text-center text-xs font-bold text-electric dark:border-slate-800 dark:bg-slate-800/60"
          >
            Open unified Inbox →
          </Link>
        </div>
      )}
    </div>
  );
}
