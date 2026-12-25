'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getEnv } from '../../../lib/env';

export default function ReconsentButtonClient() {
  const [loading, setLoading] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleAccept() {
    setLoading(true);
    setError(null);
    try {
      const apiBase = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const r = await fetch(`${apiBase}/consent/accept`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'TERMS_OF_SERVICE', version: 'v1.0' }),
      });
      if (!r.ok) throw new Error('Failed to record consent');
      setAccepted(true);
      setTimeout(() => router.replace('/dashboard'), 1500);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (accepted) {
    return (
      <p className="text-sm font-medium text-[#1B5E3B]">
        ✓ Thank you — redirecting you to your dashboard…
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleAccept}
        disabled={loading}
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B5E3B] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#155233] disabled:opacity-60 transition-colors"
      >
        {loading ? 'Recording acceptance…' : 'I accept the updated Terms of Service'}
      </button>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
