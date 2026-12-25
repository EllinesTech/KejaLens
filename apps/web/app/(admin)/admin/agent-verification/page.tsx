'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getEnv } from '../../../../lib/env';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

interface Verification {
  id: string;
  userId: string;
  type: string;
  status: string;
  createdAt: string;
  user?: { email: string };
}

export default function AgentVerificationPage() {
  const [items, setItems] = useState<Verification[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [acting, setActing] = useState<string | null>(null);

  const load = useCallback((p: number) => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/admin/verifications?page=${p}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => {
        const all: Verification[] = Array.isArray(d) ? d : (d.items ?? []);
        const agentItems = all.filter(
          (v) => v.type === 'AGENT' || v.type === 'REAL_ESTATE_AGENT',
        );
        setItems(agentItems);
        setTotal(d.total ?? agentItems.length);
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
      const r = await fetch(`${apiBase()}/admin/verifications/${id}/approve`, {
        method: 'POST',
        credentials: 'include',
      });
      if (r.ok) setItems((prev) => prev.filter((v) => v.id !== id));
      else alert('Failed to approve.');
    } finally {
      setActing(null);
    }
  }

  async function reject(id: string) {
    const reason = window.prompt('Rejection reason:');
    if (!reason) return;
    setActing(id);
    try {
      const r = await fetch(`${apiBase()}/admin/verifications/${id}/reject`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (r.ok) setItems((prev) => prev.filter((v) => v.id !== id));
      else alert('Failed to reject.');
    } finally {
      setActing(null);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Agent Verification</h1>
      <p className="text-sm text-gray-500 mb-6">Review and approve agent verification requests.</p>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load.{' '}
          <button onClick={() => load(page)} className="underline">
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <RowListSkeleton count={5} />
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-10 text-center text-gray-500 text-sm">
          No agent verifications pending.
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">User</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Type</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Submitted</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-gray-900">{v.user?.email ?? v.userId}</td>
                  <td className="px-4 py-3 text-gray-500">{v.type}</td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                      {v.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {new Date(v.createdAt).toLocaleDateString('en-KE')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => approve(v.id)}
                        disabled={acting === v.id}
                        className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reject(v.id)}
                        disabled={acting === v.id}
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
          className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
        >
          Previous
        </button>
        <span className="text-gray-500">
          Page {page} of {pageCount}
        </span>
        <button
          onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
          disabled={page >= pageCount}
          className="px-3 py-1.5 rounded-lg border border-gray-200 disabled:opacity-40 hover:bg-gray-50"
        >
          Next
        </button>
      </div>
    </div>
  );
}
