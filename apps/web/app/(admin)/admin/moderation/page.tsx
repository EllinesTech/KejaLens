'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getEnv } from '../../../../lib/env';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

interface Listing {
  id: string;
  title: string;
  category: string;
  county: string;
  createdAt: string;
  status: string;
}

export default function ListingModerationPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback((p: number) => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/admin/listings?page=${p}&status=SUBMITTED`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setListings(Array.isArray(d) ? d : (d.items ?? []));
        setTotal(d.total ?? 0);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(page);
  }, [load, page]);

  async function approve(id: string) {
    setActing(id);
    try {
      const r = await fetch(`${apiBase()}/admin/listings/${id}/publish`, {
        method: 'POST',
        credentials: 'include',
      });
      if (r.ok) {
        setListings((prev) => prev.filter((l) => l.id !== id));
        setTotal((t) => Math.max(0, t - 1));
      } else {
        alert('Failed to approve listing.');
      }
    } finally {
      setActing(null);
    }
  }

  async function reject(id: string) {
    const reason = window.prompt('Rejection reason:');
    if (!reason) return;
    setActing(id);
    try {
      const r = await fetch(`${apiBase()}/admin/listings/${id}/reject`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (r.ok) {
        setListings((prev) => prev.filter((l) => l.id !== id));
        setTotal((t) => Math.max(0, t - 1));
      } else {
        alert('Failed to reject listing.');
      }
    } finally {
      setActing(null);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Listing Moderation</h1>
      <p className="text-sm text-ink-secondary mb-6">
        Review submitted listings and approve or reject them.
      </p>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load queue.{' '}
          <button onClick={() => load(page)} className="underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <RowListSkeleton count={6} />
      ) : listings.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface px-6 py-10 text-center text-muted text-sm">
          No listings pending moderation.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-surface">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Title</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Category</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">County</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Submitted</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-surface">
              {listings.map((l) => (
                <tr key={l.id} className="hover:bg-surface">
                  <td className="px-4 py-3 text-ink max-w-xs truncate">{l.title}</td>
                  <td className="px-4 py-3 text-ink-secondary">{l.category}</td>
                  <td className="px-4 py-3 text-ink-secondary">{l.county}</td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {new Date(l.createdAt).toLocaleDateString('en-KE')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => approve(l.id)}
                        disabled={acting === l.id}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary-hover disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reject(l.id)}
                        disabled={acting === l.id}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4 flex items-center gap-2 text-sm">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
          className="px-3 py-1.5 rounded-lg border border-surface disabled:opacity-40 hover:bg-surface"
        >
          Previous
        </button>
        <span className="text-muted">
          Page {page} of {pageCount}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
          disabled={page >= pageCount}
          className="px-3 py-1.5 rounded-lg border border-surface disabled:opacity-40 hover:bg-surface"
        >
          Next
        </button>
      </div>
    </div>
  );
}
