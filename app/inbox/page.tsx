import Link from 'next/link';
import { SectionCard, Shell } from '@/components/ui';

export default function InboxPage() {
  return <Shell title="Inbox"><main className="mx-auto max-w-[1200px] p-5 sm:p-8"><p className="text-sm font-bold text-electric">Customer communication</p><h1 className="mt-2 text-3xl font-black tracking-tight">Inbox</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">Bring Gmail or Microsoft 365 conversations into the same operational workspace as customers and tasks.</p><SectionCard title="Email integration required" subtitle="No email content is shown until an administrator connects a provider" className="mt-8"><div className="rounded-xl border border-dashed border-slate-200 p-8 text-center"><p className="text-sm font-bold text-ink">Connect Gmail or Outlook</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">ORBYNIX will request read-only mail access first. Sending messages and creating tasks from email should require an explicit user action.</p><Link href="/workspace" className="mt-5 inline-block rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white">Open integrations</Link></div></SectionCard></main></Shell>;
}
