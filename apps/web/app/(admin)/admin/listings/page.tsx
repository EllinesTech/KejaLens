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
  status: string;
  category: string;
  county: string;
  createdAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: 'bg-primary/10 text-primary',
  SUBMITTED: 'bg-amber-100 text-amber-700',
  DRAFT: 'bg-surface text-ink-secondary',
  REJECTED: 'bg-red-100 text-red-700',
  SUSPENDED: 'bg-orange-100 text-orange-700',
};

const STATUSES = ['', 'PUBLISHED', 'SUBMITTED', 'DRAFT', 'REJECTED', 'SUSPENDED'];

export default function PropertyManagementPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(
    (p: number, s: string) => {
      setLoading(true);
      setError(false);
      const q = new URLSearchParams({ page: String(p) });
      if (s) q.set('status', s);
      fetch(`${apiBase()}/admin/listings?${q}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => {
          setListings(Array.isArray(d) ? d : (d.items ?? []));
          setTotal(d.total ?? 0);
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false));
    },
    [],
  );

  useEffect(() => {
    load(page, status);
  }, [load, page, status]);

  const pageCount = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-6">Property Management</h1>

      <div className="mb-4 flex items-center gap-3">
        <select
          value={status}
          onChange={(e) => { setPage(1); setStatus(e.target.value); }}
          className="border border-surface rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s || 'All statuses'}
            </option>
          ))}
        </select>
        <span className="text-sm text-muted">{total.toLocaleString('en-KE')} total</span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load listings.{' '}
          <button onClick={() => load(page, status)} className="underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <RowListSkeleton count={8} />
      ) : (
        <div className="bg-white rounded-xl border border-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-surface">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Title</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Category</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">County</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Status</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {listings.map((l) => (
                <tr key={l.id} className="hover:bg-surface">
                  <td className="px-4 py-3 text-ink max-w-xs truncate">{l.title}</td>
                  <td className="px-4 py-3 text-ink-secondary">{l.category}</td>
                  <td className="px-4 py-3 text-ink-secondary">{l.county}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_COLORS[l.status] ?? 'bg-surface text-ink-secondary'}`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {new Date(l.createdAt).toLocaleDateString('en-KE')}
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
        <span className="text-ink-secondary">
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
