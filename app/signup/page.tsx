'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useAuth } from '@/components/auth-client';

const BUSINESS_MODELS = [
  { value: 'corporate_office', label: 'Corporate Office (Dev, QA, Manager)' },
  { value: 'workshop_training', label: 'Workshop & Training' },
  { value: 'agency_services', label: 'Agency & Services' },
  { value: 'retail_inventory', label: 'Retail & Inventory' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'custom', label: 'Custom Workspace' },
];

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [businessModel, setBusinessModel] = useState('corporate_office');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup({
        full_name: fullName.trim(),
        company_name: companyName.trim(),
        business_model: businessModel,
        email: email.trim(),
        password,
      });
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create workspace');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-5 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-8 flex items-center justify-center gap-3 text-white">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-electric text-lg font-black">
            O
          </span>
          <span className="text-lg font-black tracking-[.22em]">ORBYNIX</span>
        </Link>

        <div className="rounded-3xl bg-white p-8 shadow-2xl sm:p-10">
          <h1 className="text-2xl font-black text-ink">Create your workspace</h1>
          <p className="mt-2 text-sm text-slate-400">
            Register your company as Owner. Role & module access are enforced automatically.
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs font-semibold text-orange-700">
              {error}
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <label className="block text-xs font-bold text-slate-600">
              Full name
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Morgan"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Company name
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Software Pvt Ltd"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Business model
              <select
                value={businessModel}
                onChange={(e) => setBusinessModel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric"
              >
                {BUSINESS_MODELS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Work email
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@company.com"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Password (min 8 chars)
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-electric"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="block w-full rounded-xl bg-electric py-3 text-center text-sm font-bold text-white shadow-lg shadow-blue-200 disabled:opacity-60"
            >
              {submitting ? 'Creating workspace…' : 'Create company workspace'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link href="/login" className="font-bold text-electric hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
