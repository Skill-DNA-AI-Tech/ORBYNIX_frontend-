'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Task = {
  id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'blocked' | 'done';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assignee: string;
  due_at: string;
  project_id?: string | null;
  customer_id?: string | null;
  channel_id?: string | null;
  source_message_id?: string | null;
  labels?: string[];
};
type Member = { user_id: string; display_name: string; role: string };
type Project = { id: string; name: string; key: string; status: string };
type CustomerLite = { id: string; name: string };
type Subtask = { id: string; title: string; is_done: boolean };
type Comment = { id: string; author_name: string; body: string; created_at: string };

const COLUMNS: { key: Task['status']; label: string }[] = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'blocked', label: 'Blocked' },
  { key: 'done', label: 'Done' },
];

export default function TasksPage() {
  const { profile, canAccess } = useAuth();
  const [view, setView] = useState<'kanban' | 'list' | 'timeline'>('kanban');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<CustomerLite[]>([]);
  const [filterPriority, setFilterPriority] = useState('all');
  const [filterAssignee, setFilterAssignee] = useState('all');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newSubtask, setNewSubtask] = useState('');
  const [newComment, setNewComment] = useState('');
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskProjectId, setTaskProjectId] = useState('');
  const [taskCustomerId, setTaskCustomerId] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<Task['priority']>('medium');
  const [dueDate, setDueDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [projectName, setProjectName] = useState('');
  const [projectKey, setProjectKey] = useState('');
  const [error, setError] = useState<string | null>(null);

  const canCreate = canAccess('projects_tasks', 'create');
  const canEdit = canAccess('projects_tasks', 'edit');
  const canDelete = canAccess('projects_tasks', 'delete');

  const loadAll = useCallback(async () => {
    if (!profile) return;
    const [tRes, mRes, pRes, cRes] = await Promise.allSettled([
      apiFetch<{ items: Task[] }>('/api/v1/tasks'),
      apiFetch<{ items: Member[] }>('/api/v1/members'),
      apiFetch<{ items: Project[] }>('/api/v1/projects'),
      apiFetch<{ items: CustomerLite[] }>('/api/v1/customers'),
    ]);
    if (tRes.status === 'fulfilled') setTasks(tRes.value.items || []);
    if (mRes.status === 'fulfilled') {
      const list = mRes.value.items || [];
      setMembers(list);
      setAssignee((prev) => prev || list[0]?.display_name || profile.display_name);
    }
    if (pRes.status === 'fulfilled') setProjects(pRes.value.items || []);
    if (cRes.status === 'fulfilled') setCustomers(cRes.value.items || []);
  }, [profile]);

  useEffect(() => {
    void loadAll();
    const timer = setInterval(() => void loadAll(), 12000);
    return () => clearInterval(timer);
  }, [loadAll]);

  useEffect(() => {
    if (!selectedTask) return;
    void Promise.allSettled([
      apiFetch<{ items: Subtask[] }>(`/api/v1/tasks/${selectedTask.id}/subtasks`),
      apiFetch<{ items: Comment[] }>(`/api/v1/comments?entity_type=task&entity_id=${encodeURIComponent(selectedTask.id)}`),
    ]).then(([sRes, cRes]) => {
      if (sRes.status === 'fulfilled') setSubtasks(sRes.value.items || []);
      if (cRes.status === 'fulfilled') setComments(cRes.value.items || []);
    });
  }, [selectedTask]);

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await apiFetch<Task>('/api/v1/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: taskDesc.trim(),
          assignee: assignee || profile?.display_name || 'Team',
          priority,
          status: 'todo',
          due_at: new Date(`${dueDate}T12:00:00Z`).toISOString(),
          project_id: taskProjectId || null,
          customer_id: taskCustomerId || null,
        }),
      });
      setTasks((prev) => [...prev, created]);
      setTitle('');
      setTaskDesc('');
      setTaskProjectId('');
      setTaskCustomerId('');
      setShowCreate(false);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  }

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    if (!projectName.trim() || !projectKey.trim()) return;
    try {
      const p = await apiFetch<Project>('/api/v1/projects', {
        method: 'POST',
        body: JSON.stringify({ name: projectName.trim(), key: projectKey.trim().toUpperCase() }),
      });
      setProjects((prev) => [p, ...prev]);
      setProjectName('');
      setProjectKey('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create project failed');
    }
  }

  async function moveTask(taskId: string, newStatus: Task['status']) {
    if (!canEdit) return;
    const prev = tasks;
    setTasks((list) => list.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
    try {
      await apiFetch(`/api/v1/tasks/${taskId}`, { method: 'PATCH', body: JSON.stringify({ status: newStatus }) });
    } catch (err) {
      setTasks(prev);
      setError(err instanceof Error ? err.message : 'Move failed');
    }
  }

  async function deleteTask(task: Task) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try {
      await apiFetch(`/api/v1/tasks/${task.id}`, { method: 'DELETE' });
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      if (selectedTask?.id === task.id) setSelectedTask(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    }
  }

  async function addSubtask(e: FormEvent) {
    e.preventDefault();
    if (!selectedTask || !newSubtask.trim()) return;
    try {
      const s = await apiFetch<Subtask>(`/api/v1/tasks/${selectedTask.id}/subtasks`, {
        method: 'POST',
        body: JSON.stringify({ title: newSubtask.trim() }),
      });
      setSubtasks((prev) => [...prev, s]);
      setNewSubtask('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add subtask');
    }
  }

  async function toggleSubtask(s: Subtask) {
    try {
      const updated = await apiFetch<Subtask>(`/api/v1/subtasks/${s.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_done: !s.is_done }),
      });
      setSubtasks((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update subtask');
    }
  }

  async function addComment(e: FormEvent) {
    e.preventDefault();
    if (!selectedTask || !newComment.trim()) return;
    try {
      const c = await apiFetch<Comment>('/api/v1/comments', {
        method: 'POST',
        body: JSON.stringify({ entity_type: 'task', entity_id: selectedTask.id, body: newComment.trim() }),
      });
      setComments((prev) => [...prev, c]);
      setNewComment('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post comment');
    }
  }

  const visibleTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (filterPriority === 'all' || t.priority === filterPriority) &&
          (filterAssignee === 'all' || t.assignee === filterAssignee),
      ),
    [tasks, filterPriority, filterAssignee],
  );

  return (
    <Shell title="Projects & Tasks">
      <main className="mx-auto max-w-[1440px] p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-electric">Jira / Asana-style execution</p>
            <h1 className="mt-1 text-3xl font-black tracking-tight">Projects & Tasks</h1>
            <p className="mt-1 text-sm text-slate-400">Drag cards between columns, add subtasks, and discuss inline.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['kanban', 'list', 'timeline'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setView(m)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold capitalize ${
                  view === m ? 'bg-ink text-white' : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
            {canCreate && (
              <button type="button" onClick={() => setShowCreate((v) => !v)} className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
                {showCreate ? 'Cancel' : '+ New task'}
              </button>
            )}
          </div>
        </div>

        {/* Projects bar */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {projects.map((p) => (
            <span key={p.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-electric dark:bg-blue-950/60">
              {p.key} · {p.name}
            </span>
          ))}
          {canCreate && (
            <form onSubmit={(e) => void handleCreateProject(e)} className="flex gap-1.5">
              <input value={projectKey} onChange={(e) => setProjectKey(e.target.value)} placeholder="KEY" maxLength={8} className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs uppercase dark:border-slate-700 dark:bg-slate-800" />
              <input value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="New project name" className="w-40 rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800" />
              <button type="submit" className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-ink dark:bg-slate-800 dark:text-white">+ Project</button>
            </form>
          )}
        </div>

        {/* Filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
            <option value="all">All priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <select value={filterAssignee} onChange={(e) => setFilterAssignee(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900">
            <option value="all">All assignees</option>
            {members.map((m) => <option key={m.user_id} value={m.display_name}>{m.display_name}</option>)}
          </select>
        </div>

        {showCreate && (
          <form onSubmit={(e) => void handleCreateTask(e)} className="mt-5 space-y-3 rounded-2xl border border-blue-100 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Task title" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm lg:col-span-2 dark:border-slate-700 dark:bg-slate-800" />
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                {members.map((m) => <option key={m.user_id} value={m.display_name}>{m.display_name}</option>)}
                {!members.length && <option value={profile?.display_name || 'Team'}>{profile?.display_name || 'Team'}</option>}
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])} className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} placeholder="Description (optional)" className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
              <select value={taskProjectId} onChange={(e) => setTaskProjectId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                <option value="">No project linked</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.key} · {p.name}</option>)}
              </select>
              <div className="flex gap-2">
                <select value={taskCustomerId} onChange={(e) => setTaskCustomerId(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800">
                  <option value="">No customer linked</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <button type="submit" className="rounded-xl bg-ink px-5 py-2 text-xs font-bold text-white">Add</button>
              </div>
            </div>
          </form>
        )}

        {error && <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">{error}</div>}

        {view === 'kanban' && (
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const colTasks = visibleTasks.filter((t) => t.status === col.key);
              return (
                <div
                  key={col.key}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => { if (draggingId) void moveTask(draggingId, col.key); setDraggingId(null); }}
                  className="min-h-[300px] rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-slate-500">{col.label}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-ink dark:bg-slate-800 dark:text-white">{colTasks.length}</span>
                  </div>
                  <div className="space-y-2.5">
                    {colTasks.map((t) => (
                      <div
                        key={t.id}
                        draggable={canEdit}
                        onDragStart={() => setDraggingId(t.id)}
                        onClick={() => setSelectedTask(t)}
                        className="cursor-pointer rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:border-electric dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${t.priority === 'urgent' ? 'bg-red-50 text-red-700' : t.priority === 'high' ? 'bg-orange-50 text-orange-700' : 'bg-blue-50 text-electric'}`}>
                            {t.priority}
                          </span>
                          <span className="text-[10px] text-slate-400">{new Date(t.due_at).toLocaleDateString()}</span>
                        </div>
                        <p className="mt-2 text-sm font-bold text-ink dark:text-white">{t.title}</p>
                        <p className="mt-2 text-xs text-slate-500">{t.assignee}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {view === 'list' && (
          <SectionCard title={`All tasks (${visibleTasks.length})`} className="mt-6">
            <div className="mt-4 space-y-2">
              {visibleTasks.map((t) => (
                <div key={t.id} onClick={() => setSelectedTask(t)} className="flex cursor-pointer flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-3.5 hover:border-electric dark:border-slate-800">
                  <span className="flex-1 text-sm font-bold text-ink dark:text-white">{t.title}</span>
                  <span className="text-xs text-slate-500">{t.assignee}</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">{t.status.replace('_', ' ')}</span>
                  <span className="text-xs text-slate-400">{new Date(t.due_at).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        {view === 'timeline' && (
          <SectionCard title="Due-date timeline" className="mt-6">
            <div className="mt-4 space-y-2">
              {[...visibleTasks].sort((a, b) => a.due_at.localeCompare(b.due_at)).map((t) => (
                <div key={t.id} onClick={() => setSelectedTask(t)} className="flex cursor-pointer items-center gap-4 rounded-xl border border-slate-100 p-3.5 dark:border-slate-800">
                  <span className="w-24 shrink-0 text-xs font-black text-electric">{new Date(t.due_at).toLocaleDateString()}</span>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-ink dark:text-white">{t.title}</p>
                    <p className="text-xs text-slate-400">{t.assignee} · {t.status.replace('_', ' ')}</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}

        {selectedTask && (
          <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50" onClick={() => setSelectedTask(null)}>
            <div className="h-full w-full max-w-md overflow-y-auto bg-white p-6 shadow-2xl dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-black text-ink dark:text-white">{selectedTask.title}</h2>
                <button type="button" onClick={() => setSelectedTask(null)} className="text-sm font-bold text-slate-400">✕</button>
              </div>
              <p className="mt-1 text-xs text-slate-400">{selectedTask.assignee} · Due {new Date(selectedTask.due_at).toLocaleDateString()}</p>
              {selectedTask.description && (
                <p className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {selectedTask.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {COLUMNS.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => { void moveTask(selectedTask.id, c.key); setSelectedTask({ ...selectedTask, status: c.key }); }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${selectedTask.status === c.key ? 'bg-electric text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}`}
                  >
                    {c.label}
                  </button>
                ))}
                {canDelete && (
                  <button type="button" onClick={() => void deleteTask(selectedTask)} className="ml-auto text-xs font-bold text-red-600">Delete</button>
                )}
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Subtask Checklist</h3>
                <div className="mt-2 space-y-1.5">
                  {subtasks.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 rounded-lg border border-slate-100 p-2 text-xs dark:border-slate-800">
                      <input type="checkbox" checked={s.is_done} onChange={() => void toggleSubtask(s)} />
                      <span className={s.is_done ? 'line-through text-slate-400' : ''}>{s.title}</span>
                    </label>
                  ))}
                </div>
                <form onSubmit={(e) => void addSubtask(e)} className="mt-2 flex gap-2">
                  <input value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} placeholder="Add subtask…" className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <button type="submit" className="rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white">Add</button>
                </form>
              </div>

              <div className="mt-6">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Comments & Activity</h3>
                <div className="mt-2 space-y-2">
                  {comments.map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800">
                      <p className="font-bold text-ink dark:text-white">{c.author_name}</p>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-300">{c.body}</p>
                    </div>
                  ))}
                </div>
                <form onSubmit={(e) => void addComment(e)} className="mt-2 flex gap-2">
                  <input value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder="Write comment (@name)…" className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <button type="submit" className="rounded-lg bg-electric px-3 py-1.5 text-xs font-bold text-white">Post</button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>
    </Shell>
  );
}
