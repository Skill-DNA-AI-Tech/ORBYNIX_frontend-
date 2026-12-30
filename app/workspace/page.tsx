'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Channel = {
  id: string;
  name: string;
  description?: string | null;
  channel_type: string;
  meeting_url?: string | null;
};
type Message = {
  id: string;
  channel_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  created_at: string;
  parent_message_id?: string | null;
  is_pinned?: boolean;
  is_deleted?: boolean;
  edited_at?: string | null;
};
type Reaction = { message_id: string; user_id: string; emoji: string };

const EMOJIS = ['👍', '✅', '🔥', '👀'];

export default function WorkspacePage() {
  const { profile, canAccess } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selected, setSelected] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [reactions, setReactions] = useState<Record<string, Reaction[]>>({});
  const [threadParent, setThreadParent] = useState<Message | null>(null);
  const [draft, setDraft] = useState('');
  const [threadDraft, setThreadDraft] = useState('');
  const [search, setSearch] = useState('');
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelType, setNewChannelType] = useState<'public' | 'private' | 'dm'>('public');
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [editingMsg, setEditingMsg] = useState<{ id: string; body: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const canCreate = canAccess('connect_chat', 'create');

  const loadChannels = useCallback(async () => {
    if (!profile) return;
    try {
      const ch = await apiFetch<{ items: Channel[] }>('/api/v1/channels');
      setChannels(ch.items || []);
      setSelected((prev) => prev || ch.items?.[0] || null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load channels');
    }
  }, [profile]);

  const loadMessages = useCallback(async (channelId: string) => {
    if (!profile) return;
    try {
      const [msgRes, rxRes] = await Promise.allSettled([
        apiFetch<{ items: Message[] }>(`/api/v1/channels/${encodeURIComponent(channelId)}/messages`),
        apiFetch<{ reactions: Record<string, Reaction[]> }>(`/api/v1/channels/${encodeURIComponent(channelId)}/reactions`),
      ]);
      if (msgRes.status === 'fulfilled') setMessages(msgRes.value.items || []);
      if (rxRes.status === 'fulfilled') setReactions(rxRes.value.reactions || {});
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load messages');
    }
  }, [profile]);

  useEffect(() => {
    void loadChannels();
  }, [loadChannels]);

  useEffect(() => {
    if (!selected || !profile) return;
    void loadMessages(selected.id);
    const interval = setInterval(() => void loadMessages(selected.id), 4000);
    return () => clearInterval(interval);
  }, [selected, profile, loadMessages]);

  async function sendMessage(e: FormEvent, parentId?: string) {
    e.preventDefault();
    if (!selected) return;
    const text = (parentId ? threadDraft : draft).trim();
    if (!text) return;
    try {
      const created = await apiFetch<Message>(
        `/api/v1/channels/${encodeURIComponent(selected.id)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            body: text,
            parent_message_id: parentId || null,
          }),
        },
      );
      setMessages((prev) => [...prev, created]);
      if (parentId) setThreadDraft('');
      else setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Send failed');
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
          channel_type: newChannelType,
          description: newChannelType === 'dm' ? 'Direct message room' : 'Workspace channel',
        }),
      });
      setChannels((prev) => [...prev, created]);
      setSelected(created);
      setNewChannelName('');
      setShowNewChannel(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create channel');
    }
  }

  async function startInstantCall() {
    try {
      const res = await apiFetch<{ meeting_url: string }>('/api/v1/meetings/instant', { method: 'POST' });
      if (selected && canCreate) {
        await apiFetch(`/api/v1/channels/${selected.id}/messages`, {
          method: 'POST',
          body: JSON.stringify({ body: `Started a live video call: ${res.meeting_url}` }),
        });
        await loadMessages(selected.id);
      }
      window.open(res.meeting_url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start call');
    }
  }

  async function convertMessage(msg: Message, target: 'task' | 'defect' | 'event') {
    setError(null);
    setNotice(null);
    try {
      if (target === 'task') {
        await apiFetch('/api/v1/tasks', {
          method: 'POST',
          body: JSON.stringify({
            title: msg.body.slice(0, 120),
            description: `Created from #${selected?.name} message by ${msg.sender_name}:\n${msg.body}`,
            status: 'todo',
            priority: 'medium',
            assignee: profile?.display_name || 'Team',
            due_at: new Date(Date.now() + 86400000 * 2).toISOString(),
            channel_id: selected?.id,
            source_message_id: msg.id,
          }),
        });
        setNotice('Task created with backlink to this conversation.');
      } else if (target === 'defect') {
        await apiFetch('/api/v1/defects', {
          method: 'POST',
          body: JSON.stringify({
            title: msg.body.slice(0, 120),
            description: `Logged from #${selected?.name} (${msg.sender_name}):\n${msg.body}`,
            severity: 'high',
            linked_channel_id: selected?.id,
            source_message_id: msg.id,
          }),
        });
        setNotice('Defect logged in QA tracker with backlink to this channel.');
      } else {
        const start = new Date(Date.now() + 3600000);
        const end = new Date(start.getTime() + 1800000);
        await apiFetch('/api/v1/calendar/events', {
          method: 'POST',
          body: JSON.stringify({
            title: msg.body.slice(0, 100),
            starts_at: start.toISOString(),
            ends_at: end.toISOString(),
            location: 'ORBYNIX Meeting',
            provider: 'internal',
          }),
        });
        setNotice('Event scheduled on Shared Calendar.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to create ${target}`);
    }
  }

  async function toggleReaction(msgId: string, emoji: string) {
    try {
      await apiFetch(`/api/v1/messages/${msgId}/reactions`, { method: 'POST', body: JSON.stringify({ emoji }) });
      if (selected) await loadMessages(selected.id);
    } catch {
      // Ignore if migration not applied yet
    }
  }

  async function togglePin(msg: Message) {
    try {
      await apiFetch(`/api/v1/messages/${msg.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_pinned: !msg.is_pinned }),
      });
      if (selected) await loadMessages(selected.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to pin message');
    }
  }

  async function saveEdit() {
    if (!editingMsg || !editingMsg.body.trim()) return;
    try {
      await apiFetch(`/api/v1/messages/${editingMsg.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ body: editingMsg.body.trim() }),
      });
      setEditingMsg(null);
      if (selected) await loadMessages(selected.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to edit message');
    }
  }

  async function deleteMsg(msgId: string) {
    if (!window.confirm('Delete this message?')) return;
    try {
      await apiFetch(`/api/v1/messages/${msgId}`, { method: 'DELETE' });
      if (selected) await loadMessages(selected.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete message');
    }
  }

  const filteredMessages = messages.filter(
    (m) =>
      !m.parent_message_id &&
      (!search.trim() ||
        m.body.toLowerCase().includes(search.toLowerCase()) ||
        m.sender_name.toLowerCase().includes(search.toLowerCase())),
  );
  const pinnedMessages = messages.filter((m) => m.is_pinned && !m.is_deleted);
  const threadReplies = threadParent ? messages.filter((m) => m.parent_message_id === threadParent.id) : [];

  return (
    <Shell title="Connect">
      <main className="mx-auto max-w-[1400px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Slack / Teams-style hub</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Connect Chat</h1>
            <p className="mt-1 text-sm text-slate-400">
              Turn any message into a Task, QA Defect, or Calendar Event in one click.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void startInstantCall()}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              Start video call (Jitsi)
            </button>
            {canCreate && (
              <button
                type="button"
                onClick={() => setShowNewChannel((v) => !v)}
                className="rounded-xl bg-electric px-4 py-2.5 text-xs font-bold text-white"
              >
                {showNewChannel ? 'Cancel' : '+ Channel / DM'}
              </button>
            )}
          </div>
        </div>

        {showNewChannel && (
          <form onSubmit={(e) => void handleCreateChannel(e)} className="mt-5 flex flex-wrap gap-3 rounded-2xl border border-blue-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <input required pattern="[a-zA-Z0-9_-]+" value={newChannelName} onChange={(e) => setNewChannelName(e.target.value)} placeholder="channel-name" className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <select value={newChannelType} onChange={(e) => setNewChannelType(e.target.value as 'public' | 'private' | 'dm')} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
              <option value="public">Public channel</option>
              <option value="private">Private channel</option>
              <option value="dm">Direct message</option>
            </select>
            <button type="submit" className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white">Create</button>
          </form>
        )}

        {notice && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-700">{notice}</div>}
        {error && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">{error}</div>}

        <div className={`mt-6 grid gap-6 ${threadParent ? 'lg:grid-cols-[260px_1fr_320px]' : 'lg:grid-cols-[260px_1fr]'}`}>
          <SectionCard title="Channels & DMs">
            <div className="mt-4 space-y-1.5">
              {channels.map((ch) => (
                <button
                  type="button"
                  key={ch.id}
                  onClick={() => { setSelected(ch); setThreadParent(null); }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-bold ${
                    selected?.id === ch.id ? 'bg-blue-50 text-electric dark:bg-blue-950/60' : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{ch.channel_type === 'dm' ? '@' : ch.channel_type === 'private' ? '🔒' : '#'}</span>
                  <span className="truncate">{ch.name}</span>
                </button>
              ))}
              {!channels.length && <p className="py-6 text-center text-xs text-slate-400">No channels yet.</p>}
            </div>
          </SectionCard>

          <SectionCard
            title={selected ? `# ${selected.name}` : 'Select a channel'}
            subtitle={pinnedMessages.length ? `${pinnedMessages.length} pinned message(s)` : selected?.description || 'Real-time team messaging'}
          >
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search messages in this channel…"
              className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-electric dark:border-slate-700 dark:bg-slate-800"
            />

            <div className="mt-4 max-h-[460px] min-h-[280px] space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/40">
              {filteredMessages.map((msg) => {
                const msgReactions = reactions[msg.id] || [];
                const grouped = msgReactions.reduce<Record<string, number>>((acc, r) => {
                  acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                  return acc;
                }, {});
                return (
                  <div key={msg.id} className="group rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-ink dark:text-white">{msg.sender_name}</span>
                        {msg.is_pinned && <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-black text-amber-700">PINNED</span>}
                        {msg.edited_at && <span className="text-[10px] text-slate-400">(edited)</span>}
                      </div>
                      <span className="text-[10px] text-slate-400">{new Date(msg.created_at).toLocaleString()}</span>
                    </div>

                    {editingMsg?.id === msg.id ? (
                      <div className="mt-2 flex gap-2">
                        <input value={editingMsg.body} onChange={(e) => setEditingMsg({ ...editingMsg, body: e.target.value })} className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800" />
                        <button type="button" onClick={() => void saveEdit()} className="rounded-lg bg-electric px-3 py-1 text-xs font-bold text-white">Save</button>
                        <button type="button" onClick={() => setEditingMsg(null)} className="text-xs text-slate-400">Cancel</button>
                      </div>
                    ) : (
                      <p className={`mt-1.5 whitespace-pre-wrap text-sm leading-5 ${msg.is_deleted ? 'italic text-slate-400' : 'text-slate-700 dark:text-slate-200'}`}>
                        {msg.body}
                      </p>
                    )}

                    {!msg.is_deleted && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {Object.entries(grouped).map(([emoji, count]) => (
                          <button type="button" key={emoji} onClick={() => void toggleReaction(msg.id, emoji)} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-800">
                            {emoji} {count}
                          </button>
                        ))}
                        {EMOJIS.map((emoji) => (
                          <button type="button" key={`add-${emoji}`} onClick={() => void toggleReaction(msg.id, emoji)} className="rounded px-1 text-[11px] opacity-40 hover:opacity-100">
                            {emoji}
                          </button>
                        ))}
                        <span className="mx-1 text-slate-200">|</span>
                        <button type="button" onClick={() => setThreadParent(msg)} className="text-[11px] font-bold text-electric hover:underline">Reply</button>
                        <button type="button" onClick={() => void convertMessage(msg, 'task')} className="text-[11px] font-bold text-slate-500 hover:text-electric">+ Task</button>
                        <button type="button" onClick={() => void convertMessage(msg, 'defect')} className="text-[11px] font-bold text-slate-500 hover:text-orange-600">+ Defect</button>
                        <button type="button" onClick={() => void convertMessage(msg, 'event')} className="text-[11px] font-bold text-slate-500 hover:text-emerald-600">+ Event</button>
                        <button type="button" onClick={() => void togglePin(msg)} className="text-[11px] font-bold text-slate-400 hover:text-amber-600">{msg.is_pinned ? 'Unpin' : 'Pin'}</button>
                        {msg.sender_id === profile?.user_id && (
                          <>
                            <button type="button" onClick={() => setEditingMsg({ id: msg.id, body: msg.body })} className="text-[11px] text-slate-400 hover:text-ink">Edit</button>
                            <button type="button" onClick={() => void deleteMsg(msg.id)} className="text-[11px] text-slate-400 hover:text-red-600">Delete</button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {!filteredMessages.length && <p className="py-12 text-center text-sm text-slate-400">No messages yet. Say hello to your team!</p>}
            </div>

            {selected && canCreate && (
              <form onSubmit={(e) => void sendMessage(e)} className="mt-3 flex gap-2">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message #${selected.name} (use @name to mention)`}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric dark:border-slate-700 dark:bg-slate-800"
                />
                <button type="submit" disabled={!draft.trim()} className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50">
                  Send
                </button>
              </form>
            )}
          </SectionCard>

          {threadParent && (
            <SectionCard title="Thread" subtitle={`Replying to ${threadParent.sender_name}`} action="Close" onAction={() => setThreadParent(null)}>
              <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {threadParent.body}
              </div>
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                {threadReplies.map((r) => (
                  <div key={r.id} className="rounded-lg border border-slate-100 p-2.5 text-xs dark:border-slate-800">
                    <p className="font-bold text-ink dark:text-white">{r.sender_name}</p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-300">{r.body}</p>
                  </div>
                ))}
              </div>
              <form onSubmit={(e) => void sendMessage(e, threadParent.id)} className="mt-3 flex gap-2">
                <input value={threadDraft} onChange={(e) => setThreadDraft(e.target.value)} placeholder="Reply in thread…" className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
                <button type="submit" className="rounded-lg bg-electric px-3 py-2 text-xs font-bold text-white">Send</button>
              </form>
            </SectionCard>
          )}
        </div>
      </main>
    </Shell>
  );
}
