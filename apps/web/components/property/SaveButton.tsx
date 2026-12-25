'use client';

import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

interface SaveButtonProps {
  listingId: string;
  slug: string;
}

export function SaveButton({ listingId, slug }: SaveButtonProps) {
  const { user, isLoading } = useAuth();
  const [saved, setSaved] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!user) return;
    const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    setChecking(true);
    fetch(`${apiUrl}/saved-properties`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        const items: { listingId: string }[] = Array.isArray(data)
          ? data
          : (data.items ?? []);
        setSaved(items.some((s) => s.listingId === listingId));
      })
      .catch(() => undefined)
      .finally(() => setChecking(false));
  }, [user, listingId]);

  async function handleClick() {
    if (isLoading) return;
    if (!user) {
      window.location.href = `/login?next=/properties/${slug}`;
      return;
    }
    // Optimistic toggle
    setSaved((prev) => !prev);
    const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
    try {
      await fetch(`${apiUrl}/saved-properties`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ listingId }),
      });
    } catch {
      // Revert on failure
      setSaved((prev) => !prev);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={checking}
      aria-label={saved ? 'Unsave this property' : 'Save this property'}
      aria-pressed={saved}
      className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50 ${
        saved
          ? 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100'
          : 'bg-white border-gray-200 text-ink-secondary hover:border-red-300 hover:text-red-500'
      }`}
    >
      <Heart size={16} className={saved ? 'fill-red-500 text-red-500' : ''} />
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
