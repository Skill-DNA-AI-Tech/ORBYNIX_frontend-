import Link from 'next/link';
import type { ReactNode } from 'react';

export const navItems = [
  { label: 'Overview', href: '/', icon: '⌂' },
  { label: 'Workspace', href: '/workspace', icon: '▣' },
  { label: 'Customers', href: '/customers', icon: '◎' },
  { label: 'Tasks', href: '/tasks', icon: '✓' },
  { label: 'Calendar', href: '/calendar', icon: '◷' },
  { label: 'Inbox', href: '/inbox', icon: '✉' },
  { label: 'Finance', href: '/finance', icon: '↗' },
  { label: 'Inventory', href: '/inventory', icon: '▦' },
  { label: 'Employees', href: '/employees', icon: '♙' },
  { label: 'AI Assistant', href: '/ai-assistant', icon: '✦' },
];

export function Logo() {
  return <Link href="/" className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-electric text-lg font-black text-white shadow-[0_8px_18px_rgba(47,128,255,.28)]">O</span><span className="text-[15px] font-black tracking-[.22em] text-ink">ORBYNIX</span></Link>;
}

export function Sidebar() {
  return <aside className="hidden w-[238px] shrink-0 border-r border-slate-200/80 bg-white px-4 py-6 lg:block">
    <div className="px-3"><Logo /></div>
    <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">Workspace</div>
    <nav className="mt-3 space-y-1">{navItems.map((item) => {
      const active = item.href === '/';
      return <Link key={item.href} href={item.href} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${active ? 'bg-blue-50 text-electric' : 'text-slate-500 hover:bg-slate-50 hover:text-ink'}`}><span className={`grid h-7 w-7 place-items-center rounded-lg text-base ${active ? 'bg-electric text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-white'}`}>{item.icon}</span>{item.label}</Link>;
    })}</nav>
    <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-slate-400">Manage</div>
    <Link href="/settings" className="mt-3 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-50"><span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-100">⚙</span>Settings</Link>
    <Link href="/download" className="mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-400 hover:bg-slate-50 hover:text-electric"><span className="grid h-7 w-7 place-items-center rounded-lg bg-blue-50 text-electric">↓</span>Get Android App</Link>
    <div className="mt-20 rounded-2xl bg-ink p-4 text-white"><div className="mb-3 grid h-8 w-8 place-items-center rounded-lg bg-electric">✦</div><p className="text-sm font-bold">Unlock smarter work</p><p className="mt-1 text-xs leading-5 text-slate-300">Let ORBYNIX automate the busywork.</p><Link href="/ai-assistant" className="mt-4 block rounded-lg bg-white/10 px-3 py-2 text-center text-xs font-bold text-white hover:bg-white/20">Explore AI assistant</Link></div>
  </aside>;
}

export function Header({ title = 'Overview' }: { title?: string }) {
  return <header className="flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 backdrop-blur sm:px-8"><div className="flex items-center gap-4"><div className="lg:hidden"><Logo /></div><div className="hidden text-sm font-semibold text-slate-400 lg:block">Workspace <span className="mx-2">/</span> <span className="text-ink">{title}</span></div></div><div className="flex items-center gap-3"><button className="hidden rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-500 sm:block">⌘ K <span className="ml-1 text-slate-300">Search</span></button><button aria-label="Notifications" className="relative grid h-10 w-10 place-items-center rounded-xl border border-slate-200 text-lg text-slate-500">♧<span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-electric" /></button><div className="flex items-center gap-2 border-l border-slate-200 pl-3"><div className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 text-xs font-bold text-white">AM</div><div className="hidden sm:block"><p className="text-xs font-bold text-ink">Alex Morgan</p><p className="text-[10px] text-slate-400">Admin</p></div><span className="text-xs text-slate-400">⌄</span></div></div></header>;
}

export function Shell({ children, title }: { children: ReactNode; title?: string }) { return <div className="min-h-screen bg-[#f7f9fc] text-ink"><div className="flex min-h-screen"><Sidebar /><div className="min-w-0 flex-1"><Header title={title} />{children}</div></div><div className="fixed bottom-0 left-0 right-0 z-20 flex justify-around border-t border-slate-200 bg-white px-2 py-2 lg:hidden">{navItems.slice(0, 5).map((item) => <Link key={item.href} href={item.href} className="flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-bold text-slate-400"><span className="text-base">{item.icon}</span>{item.label}</Link>)}</div></div>; }

export function KpiCard({ label, value, change, note, accent = 'blue' }: { label: string; value: string; change: string; note: string; accent?: 'blue' | 'green' | 'purple' | 'orange' }) { const colors = { blue: 'bg-blue-50 text-electric', green: 'bg-emerald-50 text-emerald-600', purple: 'bg-violet-50 text-violet-600', orange: 'bg-orange-50 text-orange-600' }; return <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)]"><div className="flex items-start justify-between"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p><span className={`rounded-lg px-2 py-1 text-[10px] font-black ${colors[accent]}`}>{change}</span></div><p className="mt-4 text-2xl font-black tracking-tight text-ink">{value}</p><p className="mt-1 text-xs text-slate-400">{note}</p></div>; }

export function SectionCard({ title, subtitle, action, children, className = '' }: { title: string; subtitle?: string; action?: string; children: ReactNode; className?: string }) { return <section className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_20px_rgba(20,37,63,.03)] ${className}`}><div className="flex items-start justify-between"><div><h2 className="text-sm font-extrabold text-ink">{title}</h2>{subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}</div>{action && <button className="text-xs font-bold text-electric hover:underline">{action} →</button>}</div>{children}</section>; }

export const activity = [{ initials: 'JD', color: 'bg-amber-100 text-amber-700', name: 'Jamie Davis', action: 'completed “Q4 campaign brief”', time: '12 min ago' }, { initials: 'SK', color: 'bg-blue-100 text-blue-700', name: 'Sam Kim', action: 'added a new customer · Northstar Co.', time: '48 min ago' }, { initials: 'AM', color: 'bg-violet-100 text-violet-700', name: 'Alex Morgan', action: 'approved 3 invoices', time: '2 hrs ago' }, { initials: 'RP', color: 'bg-emerald-100 text-emerald-700', name: 'Riley Park', action: 'updated inventory levels', time: '3 hrs ago' }];
