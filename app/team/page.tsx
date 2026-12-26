'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiFetch, useAuth } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Member = {
  id?: string | null;
  user_id: string;
  display_name: string;
  email: string;
  role: string;
  department?: string | null;
  status: string;
};

const ASSIGNABLE_ROLES = [
  { value: 'company_admin', label: 'Company Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'developer', label: 'Developer' },
  { value: 'tester', label: 'Tester (QA)' },
  { value: 'member', label: 'Member' },
];

export default function TeamPage() {
  const { profile, canAccess } = useAuth();
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('developer');
  const [department, setDepartment] = useState('Engineering');
  const [tempPassword, setTempPassword] = useState('');

  const canCreate = canAccess('team_members', 'create');
  const canEdit = canAccess('team_members', 'edit');
  const canDelete = canAccess('team_members', 'delete');

  const load = useCallback(async () => {
    if (!profile) return;
    try {
      const payload = await apiFetch<{ items: Member[] }>('/api/v1/members');
      setMembers(payload.items || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load team members');
    }
  }, [profile]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleInvite(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setStatusMsg(null);
    try {
      const created = await apiFetch<Member>('/api/v1/members', {
        method: 'POST',
        body: JSON.stringify({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          role,
          department: department.trim() || null,
          temporary_password: tempPassword.trim() ? tempPassword : null,
          redirect_to:
            typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : null,
        }),
      });
      setMembers((prev) => [...prev, created]);
      setStatusMsg(
        tempPassword.trim()
          ? `${created.display_name} added as ${created.role} and ready to sign in immediately.`
          : `Invitation sent to ${created.email}.`,
      );
      setFullName('');
      setEmail('');
      setTempPassword('');
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to invite member');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(member: Member, patch: Partial<Pick<Member, 'role' | 'status' | 'department'>>) {
    if (!member.id) return;
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await apiFetch<Member>(`/api/v1/members/${encodeURIComponent(member.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setMembers((prev) => prev.map((m) => (m.id === member.id ? updated : m)));
      setStatusMsg(`Updated ${updated.display_name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update member');
    }
  }

  async function handleDelete(member: Member) {
    if (!member.id) return;
    if (!window.confirm(`Remove ${member.display_name} (${member.email}) from the workspace?`)) return;
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch(`/api/v1/members/${encodeURIComponent(member.id)}`, { method: 'DELETE' });
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setStatusMsg(`Removed ${member.display_name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove member');
    }
  }

  return (
    <Shell title="Team">
      <main className="mx-auto max-w-[1200px] p-5 sm:p-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-electric">Corporate directory & RBAC</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight">Team Members</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Invite employees, assign Corporate Office roles (Developer, Tester, Manager), manage departments, or disable access.
            </p>
          </div>
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="w-fit rounded-xl bg-electric px-4 py-3 text-xs font-bold text-white shadow-lg shadow-blue-100"
            >
              {showForm ? 'Cancel' : '+ Invite member'}
            </button>
          )}
        </div>

        {showForm && canCreate && (
          <form
            onSubmit={(e) => void handleInvite(e)}
            className="mt-6 space-y-4 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-extrabold text-ink">Invite or provision team member</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full name"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="employee@company.com"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              >
                {ASSIGNABLE_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Department (e.g. Engineering)"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="password"
                minLength={8}
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                placeholder="Optional temporary password (leave blank to send email invite)"
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-electric"
              />
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-ink px-5 py-2.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {submitting ? 'Sending…' : tempPassword.trim() ? 'Create active account' : 'Send email invite'}
              </button>
            </div>
          </form>
        )}

        {statusMsg && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-700">
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs font-bold text-orange-700">
            {error}
          </div>
        )}

        <SectionCard
          title={`Members (${members.length})`}
          subtitle={canCreate || canEdit ? 'Manage corporate roles and access status' : 'Read-only directory'}
          className="mt-6"
        >
          <div className="mt-4 space-y-3">
            {members.length ? (
              members.map((member) => {
                const isOwner = member.role === 'owner';
                const isSelf = member.user_id === profile?.user_id;
                return (
                  <div
                    key={member.id || member.user_id}
                    className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-4"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-50 text-xs font-black text-electric">
                      {member.display_name
                        .split(/\s+/)
                        .map((p) => p[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                    <div className="min-w-[180px] flex-1">
                      <p className="text-sm font-extrabold text-ink">
                        {member.display_name}
                        {isSelf && <span className="ml-2 text-[10px] font-bold text-slate-400">(You)</span>}
                      </p>
                      <p className="text-xs text-slate-500">
                        {member.email}
                        {member.department ? ` · ${member.department}` : ''}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase ${
                        member.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : member.status === 'disabled'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {member.status}
                    </span>

                    {canEdit && !isOwner && member.id ? (
                      <>
                        <select
                          aria-label={`Role for ${member.display_name}`}
                          value={member.role}
                          onChange={(e) => void handleUpdate(member, { role: e.target.value })}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-ink"
                        >
                          {ASSIGNABLE_ROLES.map((r) => (
                            <option key={r.value} value={r.value}>
                              {r.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            void handleUpdate(member, {
                              status: member.status === 'disabled' ? 'active' : 'disabled',
                            })
                          }
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:border-electric hover:text-electric"
                        >
                          {member.status === 'disabled' ? 'Enable' : 'Disable'}
                        </button>
                      </>
                    ) : (
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-black uppercase text-electric">
                        {member.role.replace('_', ' ')}
                      </span>
                    )}

                    {canDelete && !isOwner && !isSelf && member.id && (
                      <button
                        type="button"
                        onClick={() => void handleDelete(member)}
                        className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-400 hover:border-red-200 hover:text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                No team members loaded yet.
              </div>
            )}
          </div>
        </SectionCard>
      </main>
    </Shell>
  );
}
