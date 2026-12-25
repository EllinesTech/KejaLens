'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Users, Home, MessageSquare } from 'lucide-react';
import { getEnv } from '../../../lib/env';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

interface Stats {
  userCount: number;
  listingCount: number;
  openTickets: number;
}

function StatCard({
  label,
  value,
  icon: Icon,
  loading,
}: {
  label: string;
  value: number | null;
  icon: React.ElementType;
  loading: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 flex items-center gap-4">
      <div className="p-3 rounded-full bg-emerald-50 text-emerald-700">
        <Icon size={22} />
      </div>
      <div>
        <p className="text-sm text-gray-500">{label}</p>
        {loading ? (
          <div className="mt-1 h-6 w-16 rounded bg-gray-200 animate-pulse" />
        ) : (
          <p className="text-2xl font-bold text-gray-900">
            {value !== null ? value.toLocaleString('en-KE') : '—'}
          </p>
        )}
      </div>
    </div>
  );
}

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    Promise.all([
      fetch(`${apiBase()}/admin/users?page=1`, { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : Promise.reject(r.status),
      ),
      fetch(`${apiBase()}/admin/listings?page=1`, { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : Promise.reject(r.status),
      ),
      fetch(`${apiBase()}/admin/flags?page=1`, { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : Promise.reject(r.status),
      ),
    ])
      .then(([users, listings, flags]) => {
        setStats({
          userCount: users.total ?? 0,
          listingCount: listings.total ?? 0,
          openTickets: flags.total ?? 0,
        });
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Overview</h1>

      {error && (
        <div className="mb-6 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 flex items-center gap-2">
          <span>Failed to load stats.</span>
          <button onClick={load} className="underline font-medium">
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Users"
          value={stats?.userCount ?? null}
          icon={Users}
          loading={loading}
        />
        <StatCard
          label="Total Listings"
          value={stats?.listingCount ?? null}
          icon={Home}
          loading={loading}
        />
        <StatCard
          label="Open Flags / Tickets"
          value={stats?.openTickets ?? null}
          icon={MessageSquare}
          loading={loading}
        />
      </div>
    </div>
  );
}
