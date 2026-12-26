'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

function EmployeeAcceptInviteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (!token) {
      setError('Invalid or missing invitation token.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${apiBase}/auth/employee/accept-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token, password, fullName: fullName.trim() || undefined }),
      });
      if (res.ok) {
        router.replace('/account');
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.message ?? 'Failed to activate account. The link may have expired.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-surface p-8 shadow-sm max-w-md w-full">
      <h1 className="text-2xl font-bold text-ink mb-1">Accept Invitation</h1>
      <p className="text-sm text-muted mb-6">Set your password to activate your KejaLens team account.</p>

      <div className="flex flex-col gap-4">
        <div>
          <label className="text-xs font-medium text-muted block mb-1">Full Name (optional)</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jane Doe"
            className="w-full text-sm border border-surface rounded-lg px-3 py-2.5 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted block mb-1">Password *</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            placeholder="At least 8 characters"
            className="w-full text-sm border border-surface rounded-lg px-3 py-2.5 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted block mb-1">Confirm Password *</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            placeholder="Repeat password"
            className="w-full text-sm border border-surface rounded-lg px-3 py-2.5 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          />
        </div>

        {error && (
          <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting || !password || !confirm}
          className="w-full py-2.5 text-sm font-semibold rounded-lg bg-brand-emerald text-white hover:bg-primary-hover disabled:opacity-50 transition-colors mt-1"
        >
          {submitting ? 'Activating…' : 'Activate Account'}
        </button>
      </div>
    </form>
  );
}

export default function EmployeeAcceptInvitePage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-brand-ivory flex items-center justify-center px-4 py-16">
        <Suspense fallback={<div className="text-muted text-sm">Loading…</div>}>
          <EmployeeAcceptInviteForm />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
