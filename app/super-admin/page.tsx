'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { apiFetch, useAuth, type ResolvedCard } from '@/components/auth-client';
import { SectionCard, Shell } from '@/components/ui';

type Company = {
  id: string;
  name: string;
  slug: string;
  business_model: string;
  status: string;
  max_members: number;
  member_count: number;
};

type AppRelease = {
  id: string;
  version_name: string;
  version_code: number;
  apk_url: string;
  sha256: string;
  file_size_mb: number;
  is_latest: boolean;
  published_at?: string | null;
};

type AuditLog = {
  id: string;
  actor_user_id: string;
  tenant_id?: string | null;
  action: string;
  target_type: string;
  target_id?: string | null;
  created_at: string;
};

const MODELS = [
  'corporate_office',
  'workshop_training',
  'agency_services',
  'retail_inventory',
  'manufacturing',
  'custom',
];

export default function SuperAdminPage() {
  const { profile, loading } = useAuth();
  const [tab, setTab] = useState<'companies' | 'cards' | 'releases' | 'audit'>('companies');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [cards, setCards] = useState<ResolvedCard[]>([]);
  const [releases, setReleases] = useState<AppRelease[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // New company form
  const [newCompName, setNewCompName] = useState('');
  const [newCompModel, setNewCompModel] = useState('corporate_office');
  const [newOwnerEmail, setNewOwnerEmail] = useState('');
  const [newMaxMembers, setNewMaxMembers] = useState('25');

  // New APK release form
  const [verName, setVerName] = useState('');
  const [verCode, setVerCode] = useState('2');
  const [apkUrl, setApkUrl] = useState('');
  const [sha256, setSha256] = useState('');
  const [sizeMb, setSizeMb] = useState('0');
  const [notes, setNotes] = useState('');

  const loadCompanies = useCallback(async () => {
    const list = await apiFetch<Company[]>('/api/v1/super-admin/companies');
    setCompanies(list);
    setSelectedCompanyId((prev) => prev || list[0]?.id || '');
  }, []);

  const loadCards = useCallback(async (companyId: string) => {
    if (!companyId) return;
    const list = await apiFetch<ResolvedCard[]>(`/api/v1/super-admin/companies/${companyId}/cards`);
    setCards(list);
  }, []);

  const loadReleases = useCallback(async () => {
    const list = await apiFetch<AppRelease[]>('/api/v1/super-admin/app-releases');
    setReleases(list);
  }, []);

  const loadAudit = useCallback(async () => {
    const list = await apiFetch<AuditLog[]>('/api/v1/super-admin/audit-logs');
    setAuditLogs(list);
  }, []);

  useEffect(() => {
    if (!profile?.is_super_admin) return;
    void loadCompanies().catch((e) => setError(e instanceof Error ? e.message : 'Load failed'));
    void loadReleases().catch(() => {});
    void loadAudit().catch(() => {});
  }, [profile, loadCompanies, loadReleases, loadAudit]);

  useEffect(() => {
    if (!profile?.is_super_admin || !selectedCompanyId) return;
    void loadCards(selectedCompanyId).catch((e) =>
      setError(e instanceof Error ? e.message : 'Failed loading cards'),
    );
  }, [profile, selectedCompanyId, loadCards]);

  if (loading) {
    return (
      <Shell title="Super Admin">
        <main className="mx-auto max-w-[1200px] p-8 text-sm text-slate-400">Checking access…</main>
      </Shell>
    );
  }

  if (!profile?.is_super_admin) {
    return (
      <Shell title="Super Admin">
        <main className="mx-auto max-w-[700px] p-8">
          <SectionCard title="Platform Super Admin access required" subtitle="403 Forbidden">
            <p className="mt-3 text-sm text-slate-500">
              Only accounts listed in <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">platform_admins</code> can access this console.
            </p>
            <Link href="/" className="mt-4 inline-block text-xs font-bold text-electric">
              ← Return to workspace
            </Link>
          </SectionCard>
        </main>
      </Shell>
    );
  }

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch<Company>('/api/v1/super-admin/companies', {
        method: 'POST',
        body: JSON.stringify({
          name: newCompName.trim(),
          business_model: newCompModel,
          status: 'active',
          max_members: Number(newMaxMembers) || 25,
          owner_email: newOwnerEmail.trim() || null,
        }),
      });
      setNewCompName('');
      setNewOwnerEmail('');
      setStatusMsg('Company created with business model preset.');
      await loadCompanies();
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create company failed');
    }
  }

  async function handleToggleSuspend(c: Company) {
    setError(null);
    setStatusMsg(null);
    try {
      const nextStatus = c.status === 'suspended' ? 'active' : 'suspended';
      await apiFetch(`/api/v1/super-admin/companies/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setStatusMsg(`${c.name} marked ${nextStatus}.`);
      await loadCompanies();
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    }
  }

  function patchCardLocal(key: string, patch: Partial<ResolvedCard>) {
    setCards((prev) => prev.map((c) => (c.key === key ? { ...c, ...patch } : c)));
  }

  async function handleSaveCards() {
    if (!selectedCompanyId) return;
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await apiFetch<ResolvedCard[]>(
        `/api/v1/super-admin/companies/${selectedCompanyId}/cards`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            cards: cards.map((c) => ({
              module_key: c.key,
              is_enabled: c.is_enabled,
              custom_title: c.title,
              custom_description: c.description,
              sort_order: c.sort_order,
              can_view: c.can_view,
              can_create: c.can_create,
              can_edit: c.can_edit,
              can_delete: c.can_delete,
            })),
          }),
        },
      );
      setCards(updated);
      setStatusMsg('Cards & permissions saved. Logged to audit_logs.');
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed saving cards');
    }
  }

  async function handleApplyPreset(model: string) {
    if (!selectedCompanyId) return;
    try {
      const updated = await apiFetch<ResolvedCard[]>(
        `/api/v1/super-admin/companies/${selectedCompanyId}/apply-preset`,
        { method: 'POST', body: JSON.stringify({ business_model: model }) },
      );
      setCards(updated);
      setStatusMsg(`Applied '${model}' preset.`);
      await loadCompanies();
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preset update failed');
    }
  }

  async function handlePublishRelease(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    try {
      await apiFetch('/api/v1/super-admin/app-releases', {
        method: 'POST',
        body: JSON.stringify({
          version_name: verName.trim(),
          version_code: Number(verCode),
          apk_url: apkUrl.trim(),
          sha256: sha256.trim(),
          file_size_mb: Number(sizeMb) || 0,
          release_notes: notes
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setVerName('');
      setApkUrl('');
      setSha256('');
      setNotes('');
      setStatusMsg('APK release published as latest.');
      await loadReleases();
      await loadAudit();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Release publish failed');
    }
  }

  return (
    <Shell title="Super Admin">
      <main className="mx-auto max-w-[1280px] p-5 sm:p-8">
        <div>
          <p className="text-sm font-bold text-electric">Platform control plane</p>
          <h1 className="mt-1 text-3xl font-black tracking-tight">Super Admin Console</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage companies, business-model presets, editable feature cards, APK releases, and audit logs.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {(
            [
              ['companies', 'Companies'],
              ['cards', 'Cards & Permissions'],
              ['releases', 'APK Releases'],
              ['audit', 'Audit Log'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-ink text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-electric'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {statusMsg && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-700">
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-bold text-orange-700">
            {error}
          </div>
        )}

        {tab === 'companies' && (
          <div className="mt-6 space-y-6">
            <SectionCard title="Create company">
              <form onSubmit={(e) => void handleCreateCompany(e)} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input required value={newCompName} onChange={(e) => setNewCompName(e.target.value)} placeholder="Company name" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <select value={newCompModel} onChange={(e) => setNewCompModel(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
                  {MODELS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <input value={newOwnerEmail} onChange={(e) => setNewOwnerEmail(e.target.value)} placeholder="Owner email" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <input type="number" min={1} value={newMaxMembers} onChange={(e) => setNewMaxMembers(e.target.value)} placeholder="Max members" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <button type="submit" className="rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
                  + Create company
                </button>
              </form>
            </SectionCard>

            <SectionCard title={`Companies (${companies.length})`}>
              <div className="mt-4 space-y-2.5">
                {companies.map((c) => (
                  <div key={c.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 p-4">
                    <div className="min-w-[200px] flex-1">
                      <p className="text-sm font-extrabold text-ink">{c.name}</p>
                      <p className="text-xs text-slate-400">
                        {c.business_model} · {c.member_count}/{c.max_members} members
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase ${c.status === 'suspended' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {c.status}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCompanyId(c.id);
                        setTab('cards');
                      }}
                      className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-electric"
                    >
                      Edit cards
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleSuspend(c)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600"
                    >
                      {c.status === 'suspended' ? 'Activate' : 'Suspend'}
                    </button>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {tab === 'cards' && (
          <div className="mt-6 space-y-6">
            <SectionCard title="Select company & preset">
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <select
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.business_model})</option>
                  ))}
                </select>
                <div className="flex flex-wrap gap-1.5">
                  {MODELS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => void handleApplyPreset(m)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-bold text-slate-600 hover:border-electric hover:text-electric"
                    >
                      Preset: {m.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => void handleSaveCards()}
                  className="ml-auto rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white"
                >
                  Save card config
                </button>
              </div>
            </SectionCard>

            <SectionCard title="Feature cards & CRUD permissions" subtitle="Changes take effect immediately on web & Android">
              <div className="mt-4 space-y-3">
                {cards.map((card) => (
                  <div key={card.key} className="grid gap-3 rounded-xl border border-slate-100 p-4 lg:grid-cols-[auto_1.2fr_1.4fr_80px_auto] lg:items-center">
                    <label className="flex items-center gap-2 text-xs font-bold">
                      <input
                        type="checkbox"
                        checked={card.is_enabled}
                        onChange={(e) => patchCardLocal(card.key, { is_enabled: e.target.checked })}
                      />
                      ON
                    </label>
                    <input
                      value={card.title}
                      onChange={(e) => patchCardLocal(card.key, { title: e.target.value })}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold"
                    />
                    <input
                      value={card.description}
                      onChange={(e) => patchCardLocal(card.key, { description: e.target.value })}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
                    />
                    <input
                      type="number"
                      value={card.sort_order}
                      onChange={(e) => patchCardLocal(card.key, { sort_order: Number(e.target.value) || 0 })}
                      className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"
                    />
                    <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                      {(['can_view', 'can_create', 'can_edit', 'can_delete'] as const).map((flag) => (
                        <label key={flag} className="flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={card[flag]}
                            onChange={(e) => patchCardLocal(card.key, { [flag]: e.target.checked })}
                          />
                          {flag.replace('can_', '')}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          </div>
        )}

        {tab === 'releases' && (
          <div className="mt-6 space-y-6">
            <SectionCard title="Publish new Android APK release" subtitle="Atomically becomes latest for /download and UpdateBanner">
              <form onSubmit={(e) => void handlePublishRelease(e)} className="mt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <input required value={verName} onChange={(e) => setVerName(e.target.value)} placeholder="Version name (e.g. 1.1.0)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                  <input required type="number" min={1} value={verCode} onChange={(e) => setVerCode(e.target.value)} placeholder="Version code (e.g. 2)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                  <input required value={apkUrl} onChange={(e) => setApkUrl(e.target.value)} placeholder="https://.../orbynix.apk" className="rounded-xl border border-slate-200 px-3 py-2 text-sm lg:col-span-2" />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input value={sha256} onChange={(e) => setSha256(e.target.value)} placeholder="SHA-256 checksum" className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2" />
                  <input type="number" step="0.1" value={sizeMb} onChange={(e) => setSizeMb(e.target.value)} placeholder="Size (MB)" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                </div>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Release notes (one per line)" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
                <button type="submit" className="rounded-xl bg-electric px-5 py-2.5 text-xs font-bold text-white">
                  Publish APK release
                </button>
              </form>
            </SectionCard>

            <SectionCard title="Published releases">
              <div className="mt-4 space-y-2.5">
                {releases.length ? (
                  releases.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-4">
                      <div>
                        <p className="text-sm font-bold text-ink">
                          v{r.version_name} (code {r.version_code})
                          {r.is_latest && (
                            <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                              LATEST
                            </span>
                          )}
                        </p>
                        <p className="break-all text-xs text-slate-400">{r.apk_url}</p>
                      </div>
                      <span className="text-xs font-semibold text-slate-500">{r.file_size_mb} MB</span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">No releases published via API yet (falling back to public/version.json).</p>
                )}
              </div>
            </SectionCard>
          </div>
        )}

        {tab === 'audit' && (
          <SectionCard title="Immutable audit log" className="mt-6">
            <div className="mt-4 space-y-2.5">
              {auditLogs.length ? (
                auditLogs.map((log) => (
                  <div key={log.id} className="rounded-xl border border-slate-100 p-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-ink">{log.action}</span>
                      <span className="text-slate-400">{new Date(log.created_at).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-slate-500">
                      Actor: {log.actor_user_id} · Target: {log.target_type} ({log.target_id || '—'})
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-400">No audit entries yet.</p>
              )}
            </div>
          </SectionCard>
        )}
      </main>
    </Shell>
  );
}
