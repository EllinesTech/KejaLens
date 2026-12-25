'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, BellOff, BellRing, Settings } from 'lucide-react';
import { useAuth } from '../../../lib/auth-context';
import { useAuthGuard } from '../../../lib/auth-guard';
import { getEnv } from '../../../lib/env';
import { CardGridSkeleton, RowListSkeleton } from '../../../components/ui/Skeleton';
import { ErrorState } from '../../../components/ui/ErrorState';

// ─── Types ───────────────────────────────────────────────────────────────────

interface SavedProperty {
  listingId: string;
  listing?: {
    id: string;
    title: string;
    slug: string;
    county: string;
    locality?: string;
    priceAmount: string;
    currency: string;
  };
}

interface SavedSearch {
  id: string;
  name?: string | null;
  criteria: Record<string, unknown>;
  alertEnabled: boolean;
  createdAt: string;
}

interface Enquiry {
  id: string;
  listingId: string;
  status: string;
  createdAt: string;
  listing?: { title: string; slug: string };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

function formatSearchLabel(s: SavedSearch): string {
  if (s.name) return s.name;
  const parts = Object.entries(s.criteria)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${String(v)}`);
  return parts.length > 0 ? parts.slice(0, 3).join(', ') : 'Unnamed search';
}

// ─── Saved Properties Section ────────────────────────────────────────────────

function SavedPropertiesSection() {
  const [data, setData] = useState<SavedProperty[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/saved-properties`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setData(Array.isArray(d) ? d : (d.items ?? [])))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <section>
      <h2 className="text-lg font-semibold text-ink mb-4">Saved Properties</h2>
      {loading ? (
        <CardGridSkeleton count={3} />
      ) : error ? (
        <ErrorState section="Saved Properties" onRetry={load} />
      ) : !data || data.length === 0 ? (
        <p className="text-ink-secondary text-sm">
          No saved properties.{' '}
          <Link href="/explore" className="text-primary underline">
            Browse listings
          </Link>
          .
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.map((s) => (
            <div
              key={s.listingId}
              className="border border-surface rounded-xl bg-white p-4 hover:shadow-sm transition-shadow"
            >
              {s.listing ? (
                <>
                  <Link
                    href={`/properties/${s.listing.slug}`}
                    className="font-medium text-ink hover:text-primary line-clamp-2 block"
                  >
                    {s.listing.title}
                  </Link>
                  <p className="text-sm text-ink-secondary mt-1">
                    {s.listing.locality ? `${s.listing.locality}, ` : ''}
                    {s.listing.county}
                  </p>
                  <p className="text-sm font-semibold text-primary mt-1">
                    {s.listing.currency}{' '}
                    {parseFloat(s.listing.priceAmount).toLocaleString('en-KE')}
                  </p>
                </>
              ) : (
                <span className="text-ink-secondary text-sm">Listing #{s.listingId}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ─── Saved Searches Section ───────────────────────────────────────────────────

function SavedSearchesSection() {
  const [data, setData] = useState<SavedSearch[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/saved-searches`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setData(Array.isArray(d) ? d : (d.items ?? [])))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleAlert(s: SavedSearch) {
    if (toggling) return;
    setToggling(s.id);
    const next = !s.alertEnabled;
    setData((prev) =>
      prev ? prev.map((x) => (x.id === s.id ? { ...x, alertEnabled: next } : x)) : prev,
    );
    try {
      const r = await fetch(`${apiBase()}/saved-searches/${s.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertEnabled: next }),
      });
      if (!r.ok) {
        setData((prev) =>
          prev
            ? prev.map((x) => (x.id === s.id ? { ...x, alertEnabled: s.alertEnabled } : x))
            : prev,
        );
      }
    } catch {
      setData((prev) =>
        prev
          ? prev.map((x) => (x.id === s.id ? { ...x, alertEnabled: s.alertEnabled } : x))
          : prev,
      );
    } finally {
      setToggling(null);
    }
  }

  return (
    <section>
      <h2 className="text-lg font-semibold text-ink mb-4">Saved Searches</h2>
      {loading ? (
        <RowListSkeleton count={3} />
      ) : error ? (
        <ErrorState section="Saved Searches" onRetry={load} />
      ) : !data || data.length === 0 ? (
        <p className="text-ink-secondary text-sm">
          No saved searches.{' '}
          <Link href="/explore" className="text-primary underline">
            Search listings
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-4 border border-surface rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink truncate">{formatSearchLabel(s)}</p>
                <p className="text-xs text-muted mt-0.5">
                  Saved {new Date(s.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
              <button
                onClick={() => toggleAlert(s)}
                disabled={toggling === s.id}
                aria-label={s.alertEnabled ? 'Disable alert' : 'Enable alert'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                  s.alertEnabled
                    ? 'bg-primary border-primary text-white hover:bg-primary-hover'
                    : 'bg-white border-surface text-ink-secondary hover:border-primary hover:text-primary'
                }`}
              >
                {s.alertEnabled ? <Bell size={12} /> : <BellOff size={12} />}
                {s.alertEnabled ? 'Alerts on' : 'Alerts off'}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ─── Enquiries Sent Section ───────────────────────────────────────────────────

function EnquiriesSentSection() {
  const [data, setData] = useState<Enquiry[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetch(`${apiBase()}/enquiries?sent=true`, { credentials: 'include' })
      .then((r) => {
        if (!r.ok) throw new Error('non-2xx');
        return r.json();
      })
      .then((d) => setData(Array.isArray(d) ? d : (d.items ?? [])))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const statusColors: Record<string, string> = {
    PENDING: 'bg-amber-100 text-amber-700',
    RESPONDED: 'bg-primary/10 text-primary',
    CLOSED: 'bg-surface text-muted',
  };

  return (
    <section>
      <h2 className="text-lg font-semibold text-ink mb-4">Enquiries Sent</h2>
      {loading ? (
        <RowListSkeleton count={3} />
      ) : error ? (
        <ErrorState section="Enquiries Sent" onRetry={load} />
      ) : !data || data.length === 0 ? (
        <p className="text-ink-secondary text-sm">No enquiries sent yet.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((e) => (
            <li
              key={e.id}
              className="flex items-center justify-between gap-4 border border-surface rounded-xl bg-white px-5 py-4"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink truncate">
                  {e.listing?.title ?? `Listing #${e.listingId}`}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {new Date(e.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${statusColors[e.status] ?? 'bg-surface text-ink-secondary'}`}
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

// ─── Web Push Notifications Section ─────────────────────────────────────────

function WebPushSection() {
  const [status, setStatus] = useState<'idle' | 'subscribed' | 'unsupported' | 'denied'>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      setStatus('unsupported');
      return;
    }
    if (Notification.permission === 'denied') {
      setStatus('denied');
      return;
    }
    navigator.serviceWorker.ready.then((reg) =>
      reg.pushManager.getSubscription().then((sub) => {
        setStatus(sub ? 'subscribed' : 'idle');
      }),
    );
  }, []);

  async function subscribe() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setStatus('denied');
        setBusy(false);
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKey,
      });
      await fetch(`${apiBase()}/notifications/preferences`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webPush: true, pushSubscription: sub.toJSON() }),
      });
      setStatus('subscribed');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Subscription failed');
    } finally {
      setBusy(false);
    }
  }

  async function unsubscribe() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
      await fetch(`${apiBase()}/notifications/preferences`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webPush: false }),
      });
      setStatus('idle');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to unsubscribe');
    } finally {
      setBusy(false);
    }
  }

  if (status === 'unsupported') return null;

  return (
    <section>
      <h2 className="text-lg font-semibold text-ink mb-4">Push Notifications</h2>
      <div className="border border-surface rounded-xl bg-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-medium text-ink text-sm">
            {status === 'subscribed' ? 'Push notifications are enabled' : 'Get instant property alerts'}
          </p>
          <p className="text-xs text-muted mt-0.5">
            {status === 'subscribed'
              ? 'You will be notified when new matches or price changes occur.'
              : 'Allow browser notifications to get alerts for saved searches and price drops.'}
          </p>
          {status === 'denied' && (
            <p className="text-xs text-red-600 mt-1">
              Notifications are blocked. Update your browser settings to enable them.
            </p>
          )}
          {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
        </div>
        {status !== 'denied' && (
          <button
            onClick={status === 'subscribed' ? unsubscribe : subscribe}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50 shrink-0 ${
              status === 'subscribed'
                ? 'bg-white border-surface text-ink-secondary hover:border-red-300 hover:text-red-600'
                : 'bg-primary border-primary text-white hover:bg-primary/90'
            }`}
          >
            <BellRing size={14} />
            {busy ? 'Please wait…' : status === 'subscribed' ? 'Disable alerts' : 'Enable alerts'}
          </button>
        )}
      </div>
    </section>
  );
}



const NAV_ITEMS = [
  { label: 'Saved Properties', href: '#saved-properties' },
  { label: 'Saved Searches', href: '#saved-searches' },
  { label: 'Enquiries Sent', href: '#enquiries-sent' },
  { label: 'Notifications', href: '#push-notifications' },
  { label: 'Account Settings', href: '/account/profile' },
];

function SidebarNav() {
  return (
    <nav className="flex flex-col gap-1" aria-label="Dashboard navigation">
      {NAV_ITEMS.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-ink-secondary hover:bg-surface hover:text-ink transition-colors"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function SeekerDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const { ready } = useAuthGuard();

  // ADMIN users belong in /admin, not here
  useEffect(() => {
    if (ready && user?.roles?.includes('ADMIN')) {
      router.replace('/admin');
    }
  }, [ready, user, router]);

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted text-sm">Loading dashboard…</div>
      </div>
    );
  }

  // Don't render until ADMIN redirect resolves
  if (user?.roles?.includes('ADMIN')) return null;

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ink">
          Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''}
        </h1>
        <p className="text-sm text-ink-secondary mt-1">Your property activity at a glance.</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-52 shrink-0">
          <SidebarNav />
          <div className="mt-6 pt-6 border-t border-surface">
            <Link
              href="/account/profile"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-ink-secondary hover:bg-surface hover:text-ink transition-colors"
            >
              <Settings size={15} />
              Account Settings
            </Link>
          </div>
        </aside>

        {/* Content */}
        <div className="flex-1 flex flex-col gap-10 min-w-0">
          <div id="saved-properties">
            <SavedPropertiesSection />
          </div>
          <div id="saved-searches">
            <SavedSearchesSection />
          </div>
          <div id="enquiries-sent">
            <EnquiriesSentSection />
          </div>
          <div id="push-notifications">
            <WebPushSection />
          </div>
        </div>
      </div>
    </main>
  );
}
