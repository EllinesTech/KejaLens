'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PlusCircle, Edit, Archive, Bell } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { useAuthGuard } from '../../lib/auth-guard';
import { getEnv } from '../../lib/env';
import { apiFetch } from '../../lib/api-client';
import { CardGridSkeleton, RowListSkeleton } from '../../components/ui/Skeleton';
import { ErrorState } from '../../components/ui/ErrorState';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Listing {
  id: string;
  title: string;
  slug: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  locality?: string;
  createdAt: string;
}

interface Enquiry {
  id: string;
  listingId: string;
  status: string;
  createdAt: string;
  enquirerName?: string;
  enquirerEmail?: string;
  listingTitle?: string;
  listing?: { title: string; slug: string };
}

interface Subscription {
  id: string;
  status: string;
  expiresAt: string;
  activeListingsCount?: number;
  package: {
    name: string;
    listingQuota: number;
  };
}

interface Notification {
  id: string;
  type: string;
  message: string;
  readAt?: string | null;
  createdAt: string;
}

type FetchState<T> = { state: 'loading' } | { state: 'ok'; data: T } | { state: 'error' };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

const STATUS_COLORS: Record<string, string> = {
  PUBLISHED: 'bg-emerald-100 text-emerald-800',
  PENDING_REVIEW: 'bg-amber-100 text-amber-800',
  SUBMITTED: 'bg-blue-100 text-blue-800',
  DRAFT: 'bg-gray-100 text-gray-700',
  PAUSED: 'bg-orange-100 text-orange-800',
  REJECTED: 'bg-red-100 text-red-700',
  ARCHIVED: 'bg-gray-100 text-gray-400',
};

// ─── My Listings Section ──────────────────────────────────────────────────────

function MyListingsSection() {
  const [fs, setFs] = useState<FetchState<Listing[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/listings?mine=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function archiveListing(id: string) {
    await apiFetch(`/listings/${id}/archive`, {
      method: 'POST',
    });
    setFs((prev) =>
      prev.state === 'ok'
        ? { state: 'ok', data: prev.data.map((l) => (l.id === id ? { ...l, status: 'ARCHIVED' } : l)) }
        : prev,
    );
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">My Listings</h2>
        <Link
          href="/post-property"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg transition-colors"
        >
          <PlusCircle size={15} />
          Add Listing
        </Link>
      </div>
      {fs.state === 'loading' ? (
        <CardGridSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="My Listings" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <div className="text-center py-14 border border-dashed border-gray-200 rounded-xl bg-white">
          <p className="text-gray-500 text-sm mb-3">No listings yet.</p>
          <Link
            href="/post-property"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <PlusCircle size={15} />
            Post your first property
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {fs.data.map((l) => (
            <div
              key={l.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <Link
                  href={`/properties/${l.slug}`}
                  className="font-medium text-gray-900 hover:text-emerald-700 truncate block"
                >
                  {l.title}
                </Link>
                <p className="text-xs text-gray-500 mt-0.5">
                  {l.locality ? `${l.locality}, ` : ''}
                  {l.county} · {l.currency}{' '}
                  {parseFloat(l.priceAmount).toLocaleString('en-KE')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded ${STATUS_COLORS[l.status] ?? 'bg-gray-100 text-gray-600'}`}
                >
                  {l.status}
                </span>
                <Link
                  href={`/post-property?edit=${l.id}`}
                  aria-label={`Edit ${l.title}`}
                  className="p-1.5 text-gray-400 hover:text-emerald-700 transition-colors"
                >
                  <Edit size={15} />
                </Link>
                {l.status !== 'ARCHIVED' && (
                  <button
                    onClick={() => archiveListing(l.id)}
                    aria-label={`Archive ${l.title}`}
                    className="p-1.5 text-gray-400 hover:text-orange-600 transition-colors"
                  >
                    <Archive size={15} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ─── Enquiries Received Section ───────────────────────────────────────────────

function EnquiriesReceivedSection() {
  const [fs, setFs] = useState<FetchState<Enquiry[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/enquiries?received=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statusColors: Record<string, string> = {
    PENDING: 'bg-amber-100 text-amber-700',
    RESPONDED: 'bg-emerald-100 text-emerald-700',
    CLOSED: 'bg-gray-100 text-gray-500',
  };

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Enquiries Received</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Enquiries Received" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <p className="text-gray-500 text-sm">No enquiries received yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {fs.data.map((e) => (
            <li
              key={e.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">
                  {e.enquirerName ?? e.enquirerEmail ?? 'Anonymous'}
                </p>
                <p className="text-xs text-gray-500 mt-0.5 truncate">
                  {e.listing?.title ?? e.listingTitle ?? `Listing #${e.listingId}`}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(e.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${statusColors[e.status] ?? 'bg-gray-100 text-gray-600'}`}
              >
                {e.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Package & Subscription Section ──────────────────────────────────────────

function SubscriptionSection() {
  const [fs, setFs] = useState<FetchState<Subscription | null>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/subscriptions/current`, { credentials: 'include' })
      .then((r) => {
        if (r.status === 404) return null;
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: d }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Package &amp; Subscription</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={1} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Package & Subscription" onRetry={load} />
      ) : !fs.data ? (
        <div className="border border-dashed border-gray-200 rounded-xl bg-white p-6 text-center">
          <p className="text-gray-500 text-sm mb-3">No active subscription.</p>
          <Link
            href="/subscription-and-refund-policy"
            className="text-sm text-emerald-700 underline"
          >
            View available packages
          </Link>
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl bg-white px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-gray-900">{fs.data.package.name}</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Expires {new Date(fs.data.expiresAt).toLocaleDateString('en-KE')}
              </p>
            </div>
            <span
              className={`text-xs font-medium px-2 py-1 rounded ${fs.data.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'}`}
            >
              {fs.data.status}
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-600">
              Active listings:{' '}
              <span className="font-semibold text-gray-900">
                {fs.data.activeListingsCount ?? '—'} / {fs.data.package.listingQuota}
              </span>
            </p>
            <div className="mt-2 h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-2 bg-emerald-500 rounded-full"
                style={{
                  width: `${Math.min(100, ((fs.data.activeListingsCount ?? 0) / fs.data.package.listingQuota) * 100)}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Notifications Section ────────────────────────────────────────────────────

function NotificationsSection() {
  const [fs, setFs] = useState<FetchState<Notification[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/notifications`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const unreadCount = fs.state === 'ok' ? fs.data.filter((n) => !n.readAt).length : 0;

  return (
    <section>
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Notifications</h2>
        {fs.state === 'ok' && unreadCount > 0 && (
          <span className="inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 bg-red-500 text-white text-xs font-semibold rounded-full">
            {unreadCount}
          </span>
        )}
      </div>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Notifications" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <p className="text-gray-500 text-sm">No notifications.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fs.data.slice(0, 10).map((n) => (
            <li
              key={n.id}
              className={`flex items-start gap-3 border rounded-xl bg-white px-5 py-3 ${!n.readAt ? 'border-emerald-200 bg-emerald-50/40' : 'border-gray-200'}`}
            >
              <Bell
                size={15}
                className={!n.readAt ? 'text-emerald-600 mt-0.5 shrink-0' : 'text-gray-400 mt-0.5 shrink-0'}
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm line-clamp-2 ${!n.readAt ? 'font-medium text-gray-900' : 'text-gray-600'}`}
                >
                  {n.message}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(n.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Agent: Assigned Listings ─────────────────────────────────────────────────

interface AssignedListing {
  id: string;
  title: string;
  slug: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  clientName?: string;
}

function AgentAssignedListingsSection() {
  const [fs, setFs] = useState<FetchState<AssignedListing[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/api/v1/listings?assignedToAgent=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Assigned Listings</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Assigned Listings" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <p className="text-gray-500 text-sm">No listings assigned to you yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {fs.data.map((l) => (
            <div
              key={l.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <Link
                  href={`/properties/${l.slug}`}
                  className="font-medium text-gray-900 hover:text-emerald-700 truncate block"
                >
                  {l.title}
                </Link>
                <p className="text-xs text-gray-500 mt-0.5">
                  {l.county} · {l.currency}{' '}
                  {parseFloat(l.priceAmount).toLocaleString('en-KE')}
                  {l.clientName && (
                    <span className="ml-2 text-gray-400">Client: {l.clientName}</span>
                  )}
                </p>
              </div>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${STATUS_COLORS[l.status] ?? 'bg-gray-100 text-gray-600'}`}
              >
                {l.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ─── Agent: Client Leads ──────────────────────────────────────────────────────

interface AgentLead {
  id: string;
  enquirerName?: string;
  enquirerEmail?: string;
  listingTitle?: string;
  createdAt: string;
  status?: string;
}

function AgentClientLeadsSection() {
  const [fs, setFs] = useState<FetchState<AgentLead[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/api/v1/enquiries?asAgent=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Client Leads</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Client Leads" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <p className="text-gray-500 text-sm">No client leads yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {fs.data.map((e) => (
            <li
              key={e.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">
                  {e.enquirerName ?? e.enquirerEmail ?? 'Anonymous'}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {e.listingTitle ?? '—'} ·{' '}
                  {new Date(e.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
              {e.status && (
                <span className="text-xs font-medium px-2 py-0.5 rounded shrink-0 bg-gray-100 text-gray-600">
                  {e.status}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Agent: Verification Credentials ─────────────────────────────────────────

interface VerificationStatus {
  status: string;
  submittedAt?: string;
  expiresAt?: string;
  note?: string;
}

const VERIFICATION_BADGE: Record<string, string> = {
  VERIFIED: 'bg-emerald-100 text-emerald-800',
  PENDING: 'bg-amber-100 text-amber-700',
  REJECTED: 'bg-red-100 text-red-700',
  UNVERIFIED: 'bg-gray-100 text-gray-600',
};

function AgentVerificationSection() {
  const [fs, setFs] = useState<FetchState<VerificationStatus>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/api/v1/verification/status`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: d }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Verification Credentials</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={1} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Verification Credentials" onRetry={load} />
      ) : (
        <div className="border border-gray-200 rounded-xl bg-white px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="font-medium text-gray-900">Agent verification</p>
            {fs.data.submittedAt && (
              <p className="text-xs text-gray-500 mt-0.5">
                Submitted: {new Date(fs.data.submittedAt).toLocaleDateString('en-KE')}
              </p>
            )}
            {fs.data.expiresAt && (
              <p className="text-xs text-gray-500">
                Expires: {new Date(fs.data.expiresAt).toLocaleDateString('en-KE')}
              </p>
            )}
            {fs.data.note && (
              <p className="text-xs text-gray-400 mt-1 italic">{fs.data.note}</p>
            )}
          </div>
          <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
            <span
              className={`text-xs font-medium px-2.5 py-1 rounded-full ${VERIFICATION_BADGE[fs.data.status] ?? 'bg-gray-100 text-gray-600'}`}
            >
              {fs.data.status}
            </span>
            <Link
              href="/account/verification"
              className="text-xs text-emerald-700 font-medium hover:underline"
            >
              Submit / renew documents →
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}

// ─── Developer: Development Projects ─────────────────────────────────────────

interface DevProject {
  id: string;
  title: string;
  slug: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  type?: string;
}

function DeveloperProjectsSection() {
  const [fs, setFs] = useState<FetchState<DevProject[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/api/v1/listings?type=DEVELOPMENT&mine=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const publishedCount =
    fs.state === 'ok' ? fs.data.filter((l) => l.status === 'PUBLISHED').length : null;

  return (
    <>
      {/* Projects list */}
      <section id="development-projects">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Development Projects</h2>
        {fs.state === 'loading' ? (
          <CardGridSkeleton count={3} />
        ) : fs.state === 'error' ? (
          <ErrorState section="Development Projects" onRetry={load} />
        ) : fs.data.length === 0 ? (
          <div className="text-center py-14 border border-dashed border-gray-200 rounded-xl bg-white">
            <p className="text-gray-500 text-sm mb-3">No development projects yet.</p>
            <Link
              href="/post-property"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <PlusCircle size={15} />
              Add a development
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {fs.data.map((l) => (
              <div
                key={l.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
              >
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/properties/${l.slug}`}
                    className="font-medium text-gray-900 hover:text-emerald-700 truncate block"
                  >
                    {l.title}
                  </Link>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {l.county} · {l.currency}{' '}
                    {parseFloat(l.priceAmount).toLocaleString('en-KE')}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${STATUS_COLORS[l.status] ?? 'bg-gray-100 text-gray-600'}`}
                >
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Available units counter */}
      <section id="available-units">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Units</h2>
        {fs.state === 'loading' ? (
          <RowListSkeleton count={1} />
        ) : fs.state === 'error' ? (
          <p className="text-sm text-gray-500">
            Unit count unavailable — see Development Projects above.
          </p>
        ) : (
          <div className="border border-gray-200 rounded-xl bg-white px-6 py-5">
            <p className="text-4xl font-bold text-emerald-700">{publishedCount ?? 0}</p>
            <p className="text-sm text-gray-500 mt-1">
              Published development{publishedCount === 1 ? '' : 's'} with units available
            </p>
          </div>
        )}
      </section>
    </>
  );
}

// ─── Developer: Leads ─────────────────────────────────────────────────────────

interface DevLead {
  id: string;
  enquirerName?: string;
  enquirerEmail?: string;
  listingTitle?: string;
  createdAt: string;
  status?: string;
}

function DeveloperLeadsSection() {
  const [fs, setFs] = useState<FetchState<DevLead[]>>({ state: 'loading' });

  const load = useCallback(() => {
    setFs({ state: 'loading' });
    fetch(`${apiBase()}/api/v1/enquiries?received=true&type=DEVELOPMENT`, {
      credentials: 'include',
    })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setFs({ state: 'ok', data: Array.isArray(d) ? d : (d.items ?? []) }))
      .catch(() => setFs({ state: 'error' }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Leads</h2>
      {fs.state === 'loading' ? (
        <RowListSkeleton count={3} />
      ) : fs.state === 'error' ? (
        <ErrorState section="Leads" onRetry={load} />
      ) : fs.data.length === 0 ? (
        <p className="text-gray-500 text-sm">No leads yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {fs.data.map((e) => (
            <li
              key={e.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-gray-200 rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">
                  {e.enquirerName ?? e.enquirerEmail ?? 'Anonymous'}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {e.listingTitle ?? '—'} ·{' '}
                  {new Date(e.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
              {e.status && (
                <span className="text-xs font-medium px-2 py-0.5 rounded shrink-0 bg-gray-100 text-gray-600">
                  {e.status}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Sidebar Nav ──────────────────────────────────────────────────────────────

const BASE_NAV_ITEMS = [
  { label: 'My Listings', href: '#my-listings' },
  { label: 'Enquiries Received', href: '#enquiries-received' },
  { label: 'Package & Subscription', href: '#subscription' },
  { label: 'Notifications', href: '#notifications' },
];

const AGENT_NAV_ITEMS = [
  { label: 'Assigned Listings', href: '#assigned-listings' },
  { label: 'Client Leads', href: '#client-leads' },
  { label: 'Verification Credentials', href: '#verification-credentials' },
];

const DEVELOPER_NAV_ITEMS = [
  { label: 'Development Projects', href: '#development-projects' },
  { label: 'Available Units', href: '#available-units' },
  { label: 'Leads', href: '#developer-leads' },
];

function SidebarNav({ isAgent, isDeveloper }: { isAgent: boolean; isDeveloper: boolean }) {
  const navItems = [
    ...BASE_NAV_ITEMS,
    ...(isAgent ? AGENT_NAV_ITEMS : []),
    ...(isDeveloper ? DEVELOPER_NAV_ITEMS : []),
  ];
  return (
    <nav className="flex flex-col gap-1" aria-label="Advertiser dashboard navigation">
      {navItems.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const ADVERTISER_ROLES = ['ADVERTISER', 'AGENT', 'DEVELOPER', 'ADMIN', 'OWNER', 'AGENCY'];

export default function MyListingsPage() {
  const { user } = useAuth();
  const router = useRouter();

  const { ready } = useAuthGuard({
    loginPath: '/login?next=/my-listings',
    roleMismatchPath: '/dashboard',
  });

  useEffect(() => {
    if (!ready || !user) return;
    const hasAdvertiserRole = user.roles?.some((r) => ADVERTISER_ROLES.includes(r));
    if (!hasAdvertiserRole) {
      router.replace('/dashboard');
    }
  }, [ready, user, router]);

  if (!ready) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-pulse text-gray-400 text-sm">Loading dashboard…</div>
        </div>
        <Footer />
      </>
    );
  }

  if (!user?.roles?.some((r) => ADVERTISER_ROLES.includes(r))) return null;

  const isAgent = user.roles?.includes('AGENT') ?? false;
  const isDeveloper = user.roles?.includes('DEVELOPER') ?? false;

  const dashboardTitle = isDeveloper
    ? 'Developer Dashboard'
    : isAgent
      ? 'Agent Dashboard'
      : 'Advertiser Dashboard';

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50">
        <main className="max-w-6xl mx-auto px-4 py-10">
          <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{dashboardTitle}</h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage your listings and track enquiries.
              </p>
            </div>
            <Link
              href="/post-property"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <PlusCircle size={16} />
              Add Listing
            </Link>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* Sidebar */}
            <aside className="lg:w-52 shrink-0">
              <SidebarNav isAgent={isAgent} isDeveloper={isDeveloper} />
            </aside>

            {/* Content */}
            <div className="flex-1 flex flex-col gap-10 min-w-0">
              {/* Base advertiser sections */}
              <div id="my-listings">
                <MyListingsSection />
              </div>
              <div id="enquiries-received">
                <EnquiriesReceivedSection />
              </div>
              <div id="subscription">
                <SubscriptionSection />
              </div>
              <div id="notifications">
                <NotificationsSection />
              </div>

              {/* Agent-specific sections */}
              {isAgent && (
                <>
                  <div id="assigned-listings">
                    <AgentAssignedListingsSection />
                  </div>
                  <div id="client-leads">
                    <AgentClientLeadsSection />
                  </div>
                  <div id="verification-credentials">
                    <AgentVerificationSection />
                  </div>
                </>
              )}

              {/* Developer-specific sections */}
              {isDeveloper && (
                <>
                  <DeveloperProjectsSection />
                  <div id="developer-leads">
                    <DeveloperLeadsSection />
                  </div>
                </>
              )}
            </div>
          </div>
        </main>
      </div>
      <Footer />
    </>
  );
}
