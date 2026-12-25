'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getEnv } from '../../../../lib/env';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

interface Flag {
  id: string;
  entityType: string;
  entityId: string;
  reason: string;
  status: string;
  createdAt: string;
}

export default function FraudInvestigationsPage() {
  const [items, setItems] = useState<Flag[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback((p: number) => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/admin/flags?page=${p}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        setItems(Array.isArray(d) ? d : (d.items ?? []));
        setTotal(d.total ?? 0);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load(page);
  }, [load, page]);

  const pageCount = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Fraud Investigations</h1>
      <p className="text-sm text-ink-secondary mb-6">Review flagged listings and user reports.</p>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load flags.{' '}
          <button onClick={() => load(page)} className="underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <RowListSkeleton count={6} />
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface px-6 py-10 text-center text-ink-secondary text-sm">
          No fraud reports pending.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-surface">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Entity Type</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Entity ID</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Reason</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Status</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Reported</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((f) => (
                <tr key={f.id} className="hover:bg-surface">
                  <td className="px-4 py-3 text-ink-secondary">{f.entityType}</td>
                  <td className="px-4 py-3 text-ink-secondary font-mono text-xs truncate max-w-[120px]">
                    {f.entityId}
                  </td>
                  <td className="px-4 py-3 text-ink max-w-xs truncate">{f.reason}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                      {f.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {new Date(f.createdAt).toLocaleDateString('en-KE')}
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
