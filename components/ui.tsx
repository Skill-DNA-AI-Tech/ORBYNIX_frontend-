'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useAuth } from '@/components/auth-client';

export const navItems = [
  { label: 'Overview', href: '/', icon: '⌂', key: 'overview' },
  { label: 'Workspace', href: '/workspace', icon: '▣', key: 'connect_chat' },
  { label: 'Customers', href: '/customers', icon: '◎', key: 'customers_crm' },
  { label: 'Tasks', href: '/tasks', icon: '✓', key: 'projects_tasks' },
  { label: 'Defects', href: '/defects', icon: '!', key: 'defects_qa' },
  { label: 'Calendar', href: '/calendar', icon: '◷', key: 'calendar' },
  { label: 'Inbox', href: '/inbox', icon: '✉', key: 'inbox' },
  { label: 'Finance', href: '/finance', icon: '↗', key: 'finance' },
  { label: 'Inventory', href: '/inventory', icon: '▦', key: 'inventory' },
  { label: 'Employees', href: '/employees', icon: '♙', key: 'hr_attendance' },
  { label: 'AI Assistant', href: '/ai-assistant', icon: '✦', key: 'ai_assistant' },
];

const CARD_ICONS: Record<string, string> = {
  overview: '⌂',
  connect_chat: '▣',
  projects_tasks: '✓',
  defects_qa: '!',
  workshops: '◈',
  calendar: '◷',
  customers_crm: '◎',
  team_members: '♙',
  reports: '◫',
  settings: '⚙',
  finance: '↗',
  inventory: '▦',
  hr_attendance: '♙',
  ai_assistant: '✦',
};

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
      <span className="text-[15px] font-black tracking-[.22em] text-ink">ORBYNIX</span>
    </Link>
  );
}

function useVisibleLinks() {
  const { profile } = useAuth();
  if (!profile || !profile.allowed_cards.length) {
    return navItems;
  }
  const seen = new Set<string>();
  const links: { label: string; href: string; icon: string; key: string }[] = [];
  for (const card of [...profile.allowed_cards].sort((a, b) => a.sort_order - b.sort_order)) {
    if (!card.is_enabled || !card.can_view) continue;
    if (card.key === 'settings' || card.key === 'reports' || card.key === 'team_members') continue;
    if (seen.has(card.route_web) && card.key !== 'workshops') continue;
    seen.add(card.route_web);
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
    <aside className="hidden w-[238px] shrink-0 border-r border-slate-200/80 bg-white px-4 py-6 lg:block">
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
                active ? 'bg-blue-50 text-electric' : 'text-slate-500 hover:bg-slate-50 hover:text-ink'
              }`}
            >
              <span
                className={`grid h-7 w-7 place-items-center rounded-lg text-sm font-black ${
                  active ? 'bg-electric text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white'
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
          pathname.startsWith('/team') ? 'bg-blue-50 text-electric' : 'text-slate-500 hover:bg-slate-50'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100">♙</span>Team
      </Link>
      {profile?.is_super_admin && (
        <Link
          href="/super-admin"
          className={`mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
            pathname.startsWith('/super-admin')
              ? 'bg-ink text-white'
              : 'bg-blue-50 text-electric hover:bg-blue-100'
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
        className={`mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
          pathname.startsWith('/settings') ? 'bg-blue-50 text-electric' : 'text-slate-500 hover:bg-slate-50'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100">⚙</span>Settings
      </Link>
      <Link
        href="/download"
        className={`mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
          pathname.startsWith('/download') ? 'bg-blue-50 text-electric' : 'text-slate-400 hover:bg-slate-50 hover:text-electric'
        }`}
      >
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-electric">↓</span>
        Download APK
      </Link>
    </aside>
  );
}

export function Header({ title = 'Overview' }: { title?: string }) {
  const router = useRouter();
  const { profile, logout } = useAuth();

  const displayName = profile?.display_name || 'Sign in';
  const roleLabel = profile?.is_super_admin
    ? 'Super Admin'
    : (profile?.role || 'Guest').replace('_', ' ');

  return (
    <header className="flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 backdrop-blur sm:px-8">
      <div className="flex items-center gap-4">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="hidden text-sm font-semibold text-slate-400 lg:block">
          Workspace <span className="mx-2">/</span> <span className="text-ink">{title}</span>
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <Link
          href="/download"
          className="hidden rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:border-electric hover:text-electric sm:block"
        >
          ↓ Download APK
        </Link>
        {profile ? (
          <>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 text-xs font-bold text-white">
                {initials(displayName)}
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-bold text-ink">{displayName}</p>
                <p className="text-[10px] font-bold uppercase tracking-wide text-electric">
                  {roleLabel}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void logout().then(() => router.replace('/login'))}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-500 hover:text-ink"
            >
              Sign out
            </button>
          </>
        ) : (
          <Link
            href="/login"
            className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

export function Shell({ children, title }: { children: ReactNode; title?: string }) {
  const pathname = usePathname() || '/';
  const links = useVisibleLinks().slice(0, 5);
  return (
    <div className="min-h-screen bg-[#f7f9fc] pb-16 text-ink lg:pb-0">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1">
          <Header title={title} />
          {children}
        </div>
      </div>
      <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-around border-t border-slate-200 bg-white px-2 py-2 lg:hidden">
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
    blue: 'bg-blue-50 text-electric',
    green: 'bg-emerald-50 text-emerald-600',
    purple: 'bg-violet-50 text-violet-600',
    orange: 'bg-orange-50 text-orange-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
        <span className={`rounded-lg px-2 py-1 text-[10px] font-black ${colors[accent]}`}>{change}</span>
      </div>
      <p className="mt-4 text-2xl font-black tracking-tight text-ink">{value}</p>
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
      className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)] ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold text-ink">{title}</h2>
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
