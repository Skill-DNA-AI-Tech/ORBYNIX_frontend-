'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { apiFetch } from '@/components/auth-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/v1/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          redirect_to:
            typeof window !== 'undefined' ? `${window.location.origin}/reset-password` : null,
        }),
      });
      setMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset link');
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
          <h1 className="text-2xl font-black text-ink">Reset password</h1>
          <p className="mt-2 text-sm text-slate-400">
            Enter your work email and we will send you a password reset link.
          </p>

          {message && (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700">
              {message}
            </div>
          )}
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
            <button
              type="submit"
              disabled={submitting}
              className="block w-full rounded-xl bg-electric py-3 text-center text-sm font-bold text-white shadow-lg shadow-blue-200 disabled:opacity-60"
            >
              {submitting ? 'Sending link…' : 'Send reset link'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            <Link href="/login" className="font-bold text-electric hover:underline">
              ← Back to sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
