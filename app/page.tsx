import Link from 'next/link';
import { DashboardData } from '@/components/dashboard-data';
import { Shell } from '@/components/ui';

export default function HomePage() {
  return (
    <Shell title="Overview" requireAuth={false}>
      <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold text-electric">Unified workspace</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-ink dark:text-white sm:text-4xl">
              ORBYNIX operations
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Chat, tasks, QA defects, calendar, and CRM — all live and connected.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/workspace"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-ink hover:border-electric dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              Open Connect →
            </Link>
            <Link
              href="/tasks"
              className="rounded-xl bg-electric px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-blue-200/50"
            >
              + New task
            </Link>
          </div>
        </div>
        <DashboardData />
      </main>
    </Shell>
  );
}
