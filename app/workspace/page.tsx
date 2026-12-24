'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Channel = { id: string; name: string; description?: string | null; channel_type: string };
type Message = { id: string; channel_id: string; sender_name: string; body: string; created_at: string };
type Member = { user_id: string; display_name: string; email: string; role: string; department?: string | null };
type Integration = { provider: string; status: string; scopes: string[] };

export default function WorkspacePage() {
  const { profile, canAccess } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [draft, setDraft] = useState('');
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canCreate = canAccess('connect_chat', 'create');

  const loadWorkspace = useCallback(async () => {
    if (!profile) return;
    const results = await Promise.allSettled([
      apiFetch<{ items: Channel[] }>('/api/v1/channels'),
      apiFetch<{ items: Integration[] }>('/api/v1/integrations'),
      apiFetch<{ items: Member[] }>('/api/v1/members'),
    ]);
    const [ch, integ, mem] = results;
    if (ch.status === 'fulfilled') {
      setChannels(ch.value.items || []);
      setSelectedChannel((prev) => prev || ch.value.items?.[0] || null);
    }
    if (integ.status === 'fulfilled') setIntegrations(integ.value.items || []);
    if (mem.status === 'fulfilled') setMembers(mem.value.items || []);
  }, [profile]);

  const loadMessages = useCallback(async (channelId: string) => {
    if (!profile) return;
    try {
      const payload = await apiFetch<{ items: Message[] }>(
        `/api/v1/channels/${encodeURIComponent(channelId)}/messages`,
      );
      setMessages(payload.items || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load messages');
    }
  }, [profile]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    if (!selectedChannel || !profile) return;
    void loadMessages(selectedChannel.id);
    const interval = setInterval(() => void loadMessages(selectedChannel.id), 4000);
    return () => clearInterval(interval);
  }, [selectedChannel, profile, loadMessages]);

  async function handleSendMessage(e: FormEvent) {
    e.preventDefault();
    if (!selectedChannel || !draft.trim() || sending) return;
    setSending(true);
    try {
      const created = await apiFetch<Message>(
        `/api/v1/channels/${encodeURIComponent(selectedChannel.id)}/messages`,
        { method: 'POST', body: JSON.stringify({ body: draft.trim() }) },
      );
      setMessages((prev) => [...prev, created]);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSending(false);
    }
  }

  async function handleCreateChannel(e: FormEvent) {
    e.preventDefault();
    if (!newChannelName.trim()) return;
    try {
      const created = await apiFetch<Channel>('/api/v1/channels', {
        method: 'POST',
        body: JSON.stringify({
          name: newChannelName.trim().toLowerCase().replace(/\s+/g, '-'),
          channel_type: 'public',
          description: newChannelDesc.trim() || null,
        }),
      });
      setChannels((prev) => [...prev, created]);
      setSelectedChannel(created);
      setNewChannelName('');
      setNewChannelDesc('');
      setShowNewChannel(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create channel');
    }
  }

  return (
    <Shell title="Workspace">
      <main className="mx-auto max-w-[1280px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-electric">Collaboration hub</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">Workspace</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Authenticated live channels synced every 4 seconds between web and Android.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowNewChannel((v) => !v)}
              className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white"
            >
              {showNewChannel ? 'Cancel' : '+ New channel'}
            </button>
          )}
        </div>

        {showNewChannel && canCreate && (
          <form onSubmit={(e) => void handleCreateChannel(e)} className="mt-6 flex flex-wrap gap-3 rounded-2xl border border-blue-100 bg-white p-4">
            <input required pattern="[a-zA-Z0-9_-]+" value={newChannelName} onChange={(e) => setNewChannelName(e.target.value)} placeholder="channel-name" className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <input value={newChannelDesc} onChange={(e) => setNewChannelDesc(e.target.value)} placeholder="Short description" className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" />
            <button type="submit" className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white">Create</button>
          </form>
        )}

        {error && <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">{error}</div>}

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.85fr_1.45fr]">
          <SectionCard title="Channels" subtitle="Select a channel to chat live">
            <div className="mt-5 space-y-2.5">
              {channels.map((channel) => {
                const active = selectedChannel?.id === channel.id;
                return (
                  <button
                    type="button"
                    key={channel.id}
                    onClick={() => setSelectedChannel(channel)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3.5 text-left ${active ? 'border-electric bg-blue-50/70' : 'border-slate-100 hover:bg-slate-50'}`}
                  >
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg font-black ${active ? 'bg-electric text-white' : 'bg-blue-50 text-electric'}`}>#</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{channel.name}</p>
                      <p className="mt-0.5 truncate text-xs text-slate-400">{channel.description || 'Workspace channel'}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </SectionCard>

          <SectionCard title={selectedChannel ? `# ${selectedChannel.name}` : 'Channel chat'} subtitle={selectedChannel?.description || 'Live messaging'}>
            <div className="mt-4 max-h-[380px] min-h-[240px] space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-4">
              {messages.map((msg) => (
                <div key={msg.id} className="rounded-xl border border-slate-200/80 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-ink">{msg.sender_name}</span>
                    <span className="text-[10px] text-slate-400">{new Date(msg.created_at).toLocaleString()}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-5 text-slate-700">{msg.body}</p>
                </div>
              ))}
            </div>
            {selectedChannel && canCreate && (
              <form onSubmit={(e) => void handleSendMessage(e)} className="mt-3 flex gap-2">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={`Message #${selectedChannel.name}`} className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm" />
                <button type="submit" disabled={!draft.trim() || sending} className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </form>
            )}
          </SectionCard>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <SectionCard title="Team members" subtitle="Corporate directory & roles">
            <div className="mt-4 space-y-2.5">
              {members.map((member) => (
                <div key={member.user_id} className="flex items-center justify-between rounded-xl bg-blue-50/70 p-3.5">
                  <div>
                    <p className="text-sm font-bold text-ink">{member.display_name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{member.email}{member.department ? ` · ${member.department}` : ''}</p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-[10px] font-black uppercase text-electric">{member.role}</span>
                </div>
              ))}
            </div>
          </SectionCard>
          <SectionCard title="Integrations" subtitle="Calendar, email, Slack, Teams">
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {integrations.map((integration) => (
                <div key={integration.provider} className="rounded-xl border border-slate-100 p-3.5">
                  <p className="text-sm font-bold capitalize text-ink">{integration.provider.replace('_', ' ')}</p>
                  <p className="mt-1 text-xs text-slate-400">{integration.status === 'connected' ? 'Connected' : 'Not connected'}</p>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      </main>
    </Shell>
  );
}
