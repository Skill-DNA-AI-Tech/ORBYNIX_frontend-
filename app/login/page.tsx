'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/components/auth-client';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-10 flex items-center justify-center gap-3 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-electric text-lg font-black">
            O
          </span>
          <span className="text-lg font-black tracking-[.22em]">ORBYNIX</span>
        </Link>

        <div className="rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
          <h1 className="text-2xl font-black text-ink">Welcome back</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to your company workspace.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-semibold text-orange-700">
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <label className="block text-xs font-bold text-slate-600">
              Work email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-electric"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Password
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-electric"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="block w-full rounded-xl bg-electric py-3 text-center text-sm font-bold text-white shadow-lg shadow-blue-200 disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign in to workspace'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs">
            <Link href="/forgot-password" className="font-semibold text-slate-400 hover:text-electric">
              Forgot password?
            </Link>
          </p>

          <p className="mt-4 text-center text-xs text-slate-500">
            New company?{' '}
            <Link href="/signup" className="font-bold text-electric hover:underline">
              Create workspace
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center">
          <Link
            href="/download"
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
          >
            ↓ Download ORBYNIX APK
          </Link>
        </p>
      </div>
    </main>
  );
}
