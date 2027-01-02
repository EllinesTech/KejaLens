'use client';

import React, { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { apiFetch } from '../../lib/api-client';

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
    setChecking(true);
    // Real API contract: GET /me/saved-properties returns
    // { items: SavedProperty[], total, page, pageSize } (a bare array is also
    // tolerated defensively). GETs need no CSRF token.
    apiFetch('/me/saved-properties')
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
    // Optimistic toggle against the real API contract:
    //   save   → POST   /me/saved-properties/:listingId (no body)
    //   unsave → DELETE /me/saved-properties/:listingId (no body)
    // Both are mutations, so they go through the CSRF-aware client.
    const willSave = !saved;
    const listingPath = `/me/saved-properties/${encodeURIComponent(listingId)}`;
    setSaved(willSave);
    try {
      const res = await apiFetch(listingPath, { method: willSave ? 'POST' : 'DELETE' });
      if (!res.ok) throw new Error(`saved-properties request failed: ${res.status}`);
    } catch {
      // Revert on failure
      setSaved(!willSave);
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
          : 'bg-white border-surface text-ink-secondary hover:border-red-300 hover:text-red-500'
      }`}
    >
      <Heart size={16} className={saved ? 'fill-red-500 text-red-500' : ''} />
      {saved ? 'Saved' : 'Save'}
    </button>
  );
}
