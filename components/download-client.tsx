'use client';

import { useEffect, useState } from 'react';
import { SectionCard } from '@/components/ui';

type VersionManifest = {
  version?: string;
  versionCode?: number;
  latestVersionName: string;
  latestVersionCode: number;
  minSupportedVersionCode: number;
  environment?: string;
  gitCommit?: string;
  apkUrl: string;
  sha256: string;
  fileSizeMb: number;
  releaseDate: string;
  releasedAt?: string;
  releaseNotes: string[];
};

const API_BASE_URL = (
  process.env.VITE_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  ''
).replace(/\/+$/, '');
const RELEASES_FALLBACK_URL =
  'https://github.com/Skill-DNA-AI-Tech/ORBYNIX_frontend-/releases/latest';
const CONFIGURED_APK_URL = (process.env.NEXT_PUBLIC_APK_DOWNLOAD_URL || '').trim();

export function DownloadClient() {
  const [manifest, setManifest] = useState<VersionManifest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRelease() {
      if (API_BASE_URL) {
        try {
          const apiRes = await fetch(`${API_BASE_URL}/api/v1/app-release/latest`, {
            cache: 'no-store',
            signal: controller.signal,
          });
          if (apiRes.ok) {
            const data = (await apiRes.json()) as {
              versionName: string;
              versionCode: number;
              minSupportedVersionCode: number;
              apkUrl: string;
              sha256: string;
              fileSizeMb: number;
              releaseDate: string;
              releaseNotes: string[];
            };
            setManifest({
              latestVersionName: data.versionName,
              latestVersionCode: data.versionCode,
              minSupportedVersionCode: data.minSupportedVersionCode,
              apkUrl: data.apkUrl,
              sha256: data.sha256,
              fileSizeMb: data.fileSizeMb,
              releaseDate: data.releaseDate,
              releaseNotes: data.releaseNotes,
            });
            return;
          }
        } catch {
          // Fall through to static /version.json
        }
      }

      const res = await fetch('/version.json', { cache: 'no-store', signal: controller.signal });
      if (!res.ok) throw new Error(`version.json returned ${res.status}`);
      const data = (await res.json()) as VersionManifest;
      setManifest(data);
    }

    void loadRelease().catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setError(cause instanceof Error ? cause.message : 'Unable to load release metadata.');
      }
    });
    return () => controller.abort();
  }, []);

  const directApkUrl = CONFIGURED_APK_URL || manifest?.apkUrl?.trim() || '';
  const downloadUrl = directApkUrl || RELEASES_FALLBACK_URL;
  const isFallbackLink = !directApkUrl;
  const hasChecksum = Boolean(
    manifest?.sha256 && !manifest.sha256.startsWith('REPLACE_WITH_'),
  );
  const fileSizeLabel =
    manifest && manifest.fileSizeMb > 0 ? `${manifest.fileSizeMb.toFixed(1)} MB` : 'Pending build';

  async function handleCopyChecksum() {
    if (!manifest?.sha256) return;
    try {
      await navigator.clipboard.writeText(manifest.sha256);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in non-HTTPS contexts
    }
  }

  return (
    <main className="mx-auto max-w-[1040px] p-5 sm:p-8">
      <div className="rounded-3xl bg-ink p-6 text-white shadow-xl sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4 sm:items-center">
            <img
              src="/orbynix-app-icon.png"
              alt="ORBYNIX Android app icon"
              width={64}
              height={64}
              className="h-16 w-16 shrink-0 rounded-2xl border border-white/10 shadow-lg"
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-[.2em] text-mint">
                Direct Android Release
              </p>
              <h1 className="mt-1 text-2xl font-black tracking-tight sm:text-3xl">
                ORBYNIX for Android
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Native Android APK · No Google Play account required
              </p>
            </div>
          </div>

          <a
            href={downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center justify-center rounded-xl bg-electric px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-blue-900/40 transition hover:brightness-110"
          >
            Download ORBYNIX APK
          </a>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Version
            </p>
            <p className="mt-2 text-lg font-black">
              {manifest ? `v${manifest.latestVersionName}` : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Version Code
            </p>
            <p className="mt-2 text-lg font-black">
              {manifest ? manifest.latestVersionCode : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              Release Date
            </p>
            <p className="mt-2 text-lg font-black">
              {manifest?.releaseDate || '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              File Size
            </p>
            <p className="mt-2 text-lg font-black">{fileSizeLabel}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-300">
          <span className="rounded-full bg-white/10 px-3 py-1">
            Env: <span className="text-white uppercase">{manifest?.environment || 'production'}</span>
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1">
            Min supported build: <span className="text-white">{manifest?.minSupportedVersionCode ?? 1}</span>
          </span>
          {manifest?.gitCommit ? (
            <span className="rounded-full bg-white/10 px-3 py-1 font-mono">
              commit {manifest.gitCommit.slice(0, 7)}
            </span>
          ) : null}
          {API_BASE_URL ? (
            <span className="rounded-full bg-white/10 px-3 py-1">
              API: <span className="text-white">{API_BASE_URL}</span>
            </span>
          ) : null}
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-700">
          {error}
        </div>
      )}

      {isFallbackLink && (
        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-6 text-blue-900">
          Direct APK URL is being prepared by GitHub Actions (takes ~8–12 min on first build). The button above opens{' '}
          <a href={RELEASES_FALLBACK_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline">
            GitHub Releases
          </a>{' '}
          until <code className="rounded bg-white px-1.5 py-0.5 text-xs font-bold">public/version.json</code> updates automatically — or publish a URL in <code className="rounded bg-white px-1.5 py-0.5 text-xs font-bold">/super-admin</code> → APK Releases.
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="3-step Android install guide"
          subtitle="Install directly on Android 8.0 or newer"
        >
          <ol className="mt-4 space-y-4">
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-black text-electric">
                1
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Download the APK</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Tap &ldquo;Download ORBYNIX APK&rdquo; above from Chrome or your Android browser.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-black text-electric">
                2
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Allow unknown apps if prompted</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Open the downloaded file and allow your browser to install apps when Android asks.
                </p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-50 text-xs font-black text-electric">
                3
              </span>
              <div>
                <p className="text-sm font-bold text-ink">Install and launch ORBYNIX</p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Confirm installation, open ORBYNIX, and sign in to your workspace.
                </p>
              </div>
            </li>
          </ol>
        </SectionCard>

        <SectionCard
          title="Verify integrity (SHA-256)"
          subtitle="Loaded live from /version.json — no hardcoded drift"
        >
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="break-all font-mono text-xs text-slate-700">
              {manifest?.sha256 || 'Loading checksum…'}
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-400">
              {hasChecksum
                ? 'Compare against your downloaded APK checksum.'
                : 'Checksum will update after the first signed release build.'}
            </span>
            {hasChecksum && (
              <button
                type="button"
                onClick={() => void handleCopyChecksum()}
                className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-electric hover:bg-blue-100"
              >
                {copied ? 'Copied' : 'Copy SHA-256'}
              </button>
            )}
          </div>
        </SectionCard>
      </div>

      {manifest?.releaseNotes && manifest.releaseNotes.length > 0 && (
        <SectionCard
          title="Release notes"
          subtitle={`What's included in v${manifest.latestVersionName} (build ${manifest.latestVersionCode})`}
          className="mt-6"
        >
          <ul className="mt-4 space-y-2 text-sm text-slate-600">
            {manifest.releaseNotes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-electric" />
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </main>
  );
}
