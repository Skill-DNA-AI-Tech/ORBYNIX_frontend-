'use client';

import { useEffect, useState } from 'react';
import { SectionCard, Shell } from '@/components/ui';

const API = (process.env.VITE_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/+$/, '');
type Channel = { id: string; name: string; description?: string; channel_type: string };
type Integration = { provider: string; status: string; scopes: string[] };

export default function WorkspacePage() {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!API) { setError('Production API URL is not configured.'); return; }
    const controller = new AbortController();
    Promise.all([
      fetch(`${API}/api/v1/channels`, { signal: controller.signal }).then((r) => r.ok ? r.json() : Promise.reject(new Error(`Channels returned ${r.status}`))),
      fetch(`${API}/api/v1/integrations`, { signal: controller.signal }).then((r) => r.ok ? r.json() : Promise.reject(new Error(`Integrations returned ${r.status}`))),
    ]).then(([channelPayload, integrationPayload]) => {
      setChannels(channelPayload.items || []);
      setIntegrations(integrationPayload.items || []);
    }).catch((cause: unknown) => { if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : 'Workspace API unavailable.'); });
    return () => controller.abort();
  }, []);
  return <Shell title="Workspace"><main className="mx-auto max-w-[1200px] p-5 sm:p-8"><div><p className="text-sm font-bold text-electric">Collaboration hub</p><h1 className="mt-2 text-3xl font-black tracking-tight">Workspace</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">A tenant-scoped collaboration layer for teams, channels, customer operations, and integrations.</p></div>{error && <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">{error}</div>}<div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_.85fr]"><SectionCard title="Channels" subtitle="Slack and Teams-style collaboration"><div className="mt-5 space-y-3">{channels.length ? channels.map((channel) => <div key={channel.id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-4"><span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-50 font-black text-electric">#</span><div><p className="text-sm font-bold text-ink">{channel.name}</p><p className="mt-1 text-xs text-slate-400">{channel.description || 'Workspace channel'} · {channel.channel_type}</p></div><span className="ml-auto text-xs font-bold text-slate-300">Open →</span></div>) : <div className="rounded-xl border border-dashed border-slate-200 p-6 text-sm text-slate-400">No production channels available yet.</div>}</div></SectionCard><SectionCard title="Team and permissions" subtitle="Admin-controlled workspace access"><div className="mt-5 space-y-3"><div className="flex items-center justify-between rounded-xl bg-blue-50 p-4"><div><p className="text-sm font-bold text-ink">Alex Morgan</p><p className="mt-1 text-xs text-slate-500">owner@orbynix.app</p></div><span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase tracking-wide text-electric">Owner</span></div><p className="text-xs leading-5 text-slate-400">Owners can manage members, integrations, channels, and workspace settings. New users should be invited rather than sharing test credentials.</p><button className="rounded-xl bg-ink px-4 py-3 text-xs font-bold text-white">Invite teammate</button></div></SectionCard></div><SectionCard title="Integrations" subtitle="Connect calendar, email, Slack, or Microsoft Teams" className="mt-6"><div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{integrations.length ? integrations.map((integration) => <div key={integration.provider} className="rounded-xl border border-slate-100 p-4"><p className="text-sm font-bold capitalize text-ink">{integration.provider.replace('_', ' ')}</p><p className="mt-2 text-xs text-slate-400">{integration.status === 'connected' ? 'Connected' : 'Not connected'}</p><button className="mt-4 text-xs font-bold text-electric">{integration.status === 'connected' ? 'Manage' : 'Connect'} →</button></div>) : <p className="text-sm text-slate-400">Integration records will appear after the Supabase migration is applied.</p>}</div></SectionCard></main></Shell>;
}
