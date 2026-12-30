'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/components/auth-client';
import { CommandPalette } from '@/components/command-palette';
import { NotificationsBell } from '@/components/notifications-bell';

// Strictly built, non-dummy modules only. Unbuilt roadmap modules
// (finance, inventory, hr_attendance, ai_assistant) are NEVER shown by default.
const CORE_NAV = [
  { label: 'Overview', href: '/', icon: '⌂', key: 'overview' },
  { label: 'Inbox', href: '/inbox', icon: '✉', key: 'inbox' },
  { label: 'Connect', href: '/workspace', icon: '▣', key: 'connect_chat' },
  { label: 'Tasks', href: '/tasks', icon: '✓', key: 'projects_tasks' },
  { label: 'Defects', href: '/defects', icon: '!', key: 'defects_qa' },
  { label: 'Calendar', href: '/calendar', icon: '◷', key: 'calendar' },
  { label: 'Customers', href: '/customers', icon: '◎', key: 'customers_crm' },
];

const CARD_ICONS: Record<string, string> = {
  overview: '⌂',
  connect_chat: '▣',
  projects_tasks: '✓',
  defects_qa: '!',
  calendar: '◷',
  customers_crm: '◎',
};

const HIDDEN_ROADMAP_KEYS = new Set(['finance', 'inventory', 'hr_attendance', 'ai_assistant', 'workshops', 'reports', 'settings', 'team_members']);

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'OR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-electric text-lg font-black text-white shadow-[0_8px_18px_rgba(47,128,255,.28)]">
        O
      </span>
      <span className="text-[15px] font-black tracking-[.22em] text-ink dark:text-white">ORBYNIX</span>
    </Link>
  );
}

function useVisibleLinks() {
  const { profile } = useAuth();
  if (!profile || !profile.allowed_cards.length) {
    return CORE_NAV;
  }
  const links: { label: string; href: string; icon: string; key: string }[] = [
    { label: 'Overview', href: '/', icon: '⌂', key: 'overview' },
    { label: 'Inbox', href: '/inbox', icon: '✉', key: 'inbox' },
  ];
  const seen = new Set<string>(['overview', 'inbox']);
  for (const card of [...profile.allowed_cards].sort((a, b) => a.sort_order - b.sort_order)) {
    if (!card.is_enabled || !card.can_view) continue;
    if (seen.has(card.key) || HIDDEN_ROADMAP_KEYS.has(card.key)) continue;
    seen.add(card.key);
    links.push({
      key: card.key,
      label: card.title,
      href: card.route_web,
      icon: CARD_ICONS[card.key] || '•',
    });
  }
  return links;
}

export function Sidebar() {
  const pathname = usePathname() || '/';
  const { profile } = useAuth();
  const links = useVisibleLinks();

  return (
    <aside className="hidden w-[240px] shrink-0 border-r border-slate-200/80 bg-white px-4 py-6 dark:border-slate-800 dark:bg-slate-900 lg:block">
      <div className="px-3">
        <Logo />
      </div>
      <div className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">
        {profile?.company_name || 'Workspace'}
      </div>
      <nav className="mt-3 space-y-1">
        {links.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/' || pathname === '/dashboard'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'bg-blue-50 text-electric dark:bg-blue-950/60'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-ink dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-lg text-sm font-black ${
                  active ? 'bg-electric text-white' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-8 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">
        Manage
      </div>
      <Link
        href="/team"
        className={`mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
          pathname.startsWith('/team') ? 'bg-blue-50 text-electric dark:bg-blue-950/60' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 dark:bg-slate-800">♙</span>Team
      </Link>
      {profile?.is_super_admin && (
        <Link
          href="/super-admin"
          className={`mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
            pathname.startsWith('/super-admin')
              ? 'bg-ink text-white'
              : 'bg-blue-50 text-electric hover:bg-blue-100 dark:bg-blue-950/60'
          }`}
        >
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-white/80 text-xs font-black text-ink">
            ★
          </span>
          Super Admin
        </Link>
      )}
      <Link
        href="/settings"
        className={`mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
          pathname.startsWith('/settings') ? 'bg-blue-50 text-electric dark:bg-blue-950/60' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100 dark:bg-slate-800">⚙</span>Settings
      </Link>
      <Link
        href="/download"
        className={`mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
          pathname.startsWith('/download') ? 'bg-blue-50 text-electric' : 'text-slate-400 hover:bg-slate-50 hover:text-electric dark:hover:bg-slate-800'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-electric dark:bg-slate-800">↓</span>
        Download APK
      </Link>
    </aside>
  );
}

export function Header({ title = 'Overview' }: { title?: string }) {
  const router = useRouter();
  const { profile, logout } = useAuth();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const saved = typeof window !== 'undefined' && window.localStorage.getItem('orbynix_theme') === 'dark';
    setDark(saved);
    if (saved) document.documentElement.classList.add('dark');
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    window.localStorage.setItem('orbynix_theme', next ? 'dark' : 'light');
  }

  const displayName = profile?.display_name || 'Guest';
  const roleLabel = profile?.is_super_admin
    ? 'Super Admin'
    : (profile?.role || 'Guest').replace('_', ' ');

  return (
    <header className="flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-8">
      <div className="flex items-center gap-4">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="hidden text-sm font-semibold text-slate-400 lg:block">
          {profile?.company_name || 'Workspace'} <span className="mx-2">/</span>{' '}
          <span className="text-ink dark:text-white">{title}</span>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <CommandPalette />
        <NotificationsBell />
        <button
          type="button"
          onClick={toggleTheme}
          title="Toggle light/dark mode"
          className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-sm hover:border-electric dark:border-slate-700"
        >
          {dark ? '☀' : '☾'}
        </button>
        {profile ? (
          <>
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-700 sm:flex">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 text-xs font-bold text-white">
                {initials(displayName)}
              </div>
              <div>
                <p className="text-xs font-bold text-ink dark:text-white">{displayName}</p>
                <p className="text-[10px] font-bold uppercase tracking-wide text-electric">
                  {roleLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-500 hover:text-ink dark:border-slate-700 dark:text-slate-300"
            >
              Sign out
            </button>
          </>
        ) : (
          <Link href="/login" className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

export function Shell({
  children,
  title,
  requireAuth = true,
}: {
  children: ReactNode;
  title?: string;
  requireAuth?: boolean;
}) {
  const pathname = usePathname() || '/';
  const { profile, loading, authError } = useAuth();
  const links = useVisibleLinks().slice(0, 5);
  return (
    <div className="min-h-screen bg-[#f7f9fc] pb-16 text-ink dark:bg-slate-950 dark:text-slate-100 lg:pb-0">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Header title={title} />
          {requireAuth && loading ? (
            <main className="mx-auto max-w-[900px] p-8">
              <div className="h-40 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
            </main>
          ) : requireAuth && !profile ? (
            <main className="mx-auto max-w-[680px] p-8">
              <div className="rounded-2xl border border-blue-100 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs font-black uppercase tracking-wider text-electric">Sign in required</p>
                <h1 className="mt-2 text-2xl font-black text-ink dark:text-white">
                  Sign in to access {title || 'your workspace'}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Your session has expired or you are not signed in yet. Sign in to load live data from your company workspace.
                </p>
                {authError && (
                  <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">
                    Reason: {authError}
                  </div>
                )}
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link href="/login" className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white">
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-ink dark:border-slate-700 dark:text-white"
                  >
                    Create company workspace
                  </Link>
                </div>
              </div>
            </main>
          ) : (
            children
          )}
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-around border-t border-slate-200 bg-white px-2 py-2 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
        {links.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/' || pathname === '/dashboard'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-bold ${
                active ? 'text-electric' : 'text-slate-400'
              }`}
            >
              <span className="text-base">{item.icon}</span>
              <span className="max-w-[64px] truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  change,
  note,
  accent = 'blue',
}: {
  label: string;
  value: string;
  change: string;
  note: string;
  accent?: 'blue' | 'green' | 'purple' | 'orange';
}) {
  const colors = {
    blue: 'bg-blue-50 text-electric dark:bg-blue-950/60',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60',
    purple: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60',
    orange: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60',
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)] dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <span className={`rounded-lg px-2 py-1 text-[10px] font-black ${colors[accent]}`}>{change}</span>
      </div>
      <p className="mt-4 text-2xl font-black tracking-tight text-ink dark:text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-400">{note}</p>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  onAction,
  children,
  className = '',
}: {
  title: string;
  subtitle?: string;
  action?: string;
  onAction?: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)] dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-ink dark:text-white">{title}</h2>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {action && onAction ? (
          <button type="button" onClick={onAction} className="text-xs font-bold text-electric hover:underline">
            {action} →
          </button>
        ) : action ? (
          <span className="text-xs font-bold text-slate-300">{action}</span>
        ) : null}
      </div>
      {children}
    </section>
  );
}
