'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, useAuth } from '@/components/auth-client';

type SearchHit = { id: string; title: string; subtitle: string; href: string };
type SearchResults = {
  tasks: SearchHit[];
  defects: SearchHit[];
  customers: SearchHit[];
  messages: SearchHit[];
  events: SearchHit[];
  members: SearchHit[];
};

const QUICK_LINKS: SearchHit[] = [
  { id: 'ql-home', title: 'Overview', subtitle: 'Dashboard & focus', href: '/' },
  { id: 'ql-inbox', title: 'Inbox', subtitle: 'Notifications & @mentions', href: '/inbox' },
  { id: 'ql-chat', title: 'Connect Chat', subtitle: 'Channels, threads & calls', href: '/workspace' },
  { id: 'ql-tasks', title: 'Projects & Tasks', subtitle: 'Kanban board & sprints', href: '/tasks' },
  { id: 'ql-defects', title: 'Defects & QA', subtitle: 'Bug tracker & workflow', href: '/defects' },
  { id: 'ql-cal', title: 'Shared Calendar', subtitle: 'Events, deadlines & .ics', href: '/calendar' },
  { id: 'ql-crm', title: 'Customers', subtitle: 'CRM pipeline & health', href: '/customers' },
  { id: 'ql-team', title: 'Team Members', subtitle: 'Invites & corporate roles', href: '/team' },
  { id: 'ql-settings', title: 'Workspace Settings', subtitle: 'Profile, hours & sample data', href: '/settings' },
];

export function CommandPalette() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || !query.trim() || !isAuthenticated) {
      setResults(null);
      return;
    }
    const timer = setTimeout(() => {
      setLoading(true);
      apiFetch<SearchResults>(`/api/v1/search?q=${encodeURIComponent(query.trim())}`)
        .then((data) => setResults(data))
        .catch(() => setResults(null))
        .finally(() => setLoading(false));
    }, 180);
    return () => clearTimeout(timer);
  }, [open, query, isAuthenticated]);

  function go(href: string) {
    setOpen(false);
    setQuery('');
    router.push(href);
  }

  const sections = results
    ? [
        { label: 'Tasks', items: results.tasks },
        { label: 'Defects', items: results.defects },
        { label: 'Customers', items: results.customers },
        { label: 'Messages', items: results.messages },
        { label: 'Calendar', items: results.events },
        { label: 'Team', items: results.members },
      ].filter((s) => s.items.length > 0)
    : [];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-electric hover:text-ink dark:border-slate-700 dark:text-slate-300 sm:flex"
      >
        <span>Search</span>
        <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500 dark:bg-slate-800 dark:text-slate-300">
          ⌘K
        </kbd>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 p-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center border-b border-slate-100 px-4 py-3 dark:border-slate-800">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to tasks, bugs, customers, messages, events, or teammates…"
                className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-slate-400 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2 py-1 text-[10px] font-bold text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-3">
              {loading && <p className="px-2 py-4 text-center text-xs text-slate-400">Searching workspace…</p>}

              {!query.trim() && (
                <div>
                  <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Quick jump
                  </p>
                  {QUICK_LINKS.map((item) => (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => go(item.href)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left hover:bg-blue-50 dark:hover:bg-slate-800"
                    >
                      <span className="text-sm font-bold text-ink dark:text-white">{item.title}</span>
                      <span className="text-xs text-slate-400">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              )}

              {query.trim() && !loading && sections.length === 0 && (
                <p className="px-2 py-8 text-center text-sm text-slate-400">
                  No matches found for &ldquo;{query}&rdquo;.
                </p>
              )}

              {sections.map((section) => (
                <div key={section.label} className="mb-3">
                  <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {section.label}
                  </p>
                  {section.items.map((item) => (
                    <button
                      type="button"
                      key={`${section.label}-${item.id}`}
                      onClick={() => go(item.href)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-blue-50 dark:hover:bg-slate-800"
                    >
                      <span className="truncate text-sm font-semibold text-ink dark:text-white">{item.title}</span>
                      <span className="shrink-0 text-xs text-slate-400">{item.subtitle}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
