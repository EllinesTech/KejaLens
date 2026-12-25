'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getEnv } from '../../../../lib/env';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

interface User {
  id: string;
  email: string;
  roles: string[];
  status: string;
  createdAt: string;
}

const ROLE_COLORS: Record<string, string> = {
  ADMIN: 'bg-purple-100 text-purple-700',
  ADVERTISER: 'bg-blue-100 text-blue-700',
  AGENT: 'bg-teal-100 text-teal-700',
  DEVELOPER: 'bg-orange-100 text-orange-700',
  USER: 'bg-surface text-ink-secondary',
};

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: 'bg-primary/10 text-primary',
  SUSPENDED: 'bg-red-100 text-red-700',
  PENDING: 'bg-amber-100 text-amber-700',
};

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [suspending, setSuspending] = useState<string | null>(null);

  const load = useCallback(
    (p: number) => {
      setLoading(true);
      setError(false);
      fetch(`${apiBase()}/admin/users?page=${p}`, { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d) => {
          setUsers(Array.isArray(d) ? d : (d.items ?? []));
          setTotal(d.total ?? 0);
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false));
    },
    [],
  );

  useEffect(() => {
    load(page);
  }, [load, page]);

  async function suspend(user: User) {
    const reason = window.prompt(`Reason to suspend ${user.email}:`);
    if (!reason) return;
    setSuspending(user.id);
    try {
      const r = await fetch(`${apiBase()}/admin/users/${user.id}/suspend`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason }),
      });
      if (r.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === user.id ? { ...u, status: 'SUSPENDED' } : u)),
        );
      } else {
        alert('Failed to suspend user.');
      }
    } finally {
      setSuspending(null);
    }
  }

  const filtered = search
    ? users.filter((u) => u.email.toLowerCase().includes(search.toLowerCase()))
    : users;

  const pageCount = Math.max(1, Math.ceil(total / 20));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-6">User Management</h1>

      <div className="mb-4 flex items-center gap-3">
        <input
          type="search"
          placeholder="Filter by email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border border-surface rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <span className="text-sm text-muted">{total.toLocaleString('en-KE')} total</span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load users.{' '}
          <button onClick={() => load(page)} className="underline">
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
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Email</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Roles</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Status</th>
                <th className="text-left px-4 py-3 font-medium text-ink-secondary">Joined</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-surface">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-surface">
                  <td className="px-4 py-3 text-ink">{u.email}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(u.roles ?? []).map((r) => (
                        <span
                          key={r}
                          className={`text-xs font-medium px-2 py-0.5 rounded ${ROLE_COLORS[r] ?? 'bg-surface text-ink-secondary'}`}
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_COLORS[u.status] ?? 'bg-surface text-ink-secondary'}`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-secondary">
                    {new Date(u.createdAt).toLocaleDateString('en-KE')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.status !== 'SUSPENDED' && (
                      <button
                        onClick={() => suspend(u)}
                        disabled={suspending === u.id}
                        className="text-xs text-red-600 hover:underline disabled:opacity-50"
                      >
                        Suspend
                      </button>
                    )}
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
