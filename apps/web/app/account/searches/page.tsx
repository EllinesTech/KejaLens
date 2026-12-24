'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bell, BellOff, Trash2 } from 'lucide-react';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { COMPANY_INFO } from '../../../lib/company-info';

interface SavedSearch {
  id: string;
  criteriaJson: string;
  createdAt: string;
}

interface ParsedCriteria {
  name?: string;
  alertEnabled?: boolean;
  [key: string]: unknown;
}

function parseCriteria(raw: string): ParsedCriteria {
  try {
    return JSON.parse(raw) as ParsedCriteria;
  } catch {
    return {};
  }
}

function formatCriteria(criteria: ParsedCriteria): string {
  const { name, alertEnabled: _a, ...rest } = criteria;
  if (name) return name;
  const parts = Object.entries(rest)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${String(v)}`);
  return parts.length > 0 ? parts.join(', ') : 'Unnamed search';
}

export default function SavedSearchesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/searches');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/saved-searches`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSearches(Array.isArray(data) ? data : data.items ?? []))
      .catch(() => setSearches([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function deleteSearch(id: string) {
    setUpdating(id);
    try {
      const r = await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/saved-searches/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (r.ok) {
        setSearches((prev) => prev.filter((s) => s.id !== id));
      }
    } finally {
      setUpdating(null);
    }
  }

  async function toggleAlert(search: SavedSearch) {
    const criteria = parseCriteria(search.criteriaJson);
    const newAlertEnabled = !criteria.alertEnabled;
    const newCriteriaJson = JSON.stringify({ ...criteria, alertEnabled: newAlertEnabled });
    setUpdating(search.id);
    try {
      // Optimistically update UI
      setSearches((prev) =>
        prev.map((s) => (s.id === search.id ? { ...s, criteriaJson: newCriteriaJson } : s)),
      );
      // Persist via PATCH if the backend supports it; silently ignore if not
      await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/saved-searches/${search.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ criteriaJson: newCriteriaJson }),
      });
    } finally {
      setUpdating(null);
    }
  }

  if (isLoading || !user) {
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/account" className="text-sm text-gray-500 hover:text-gray-700">
            ← My Account
          </Link>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Saved Searches</h1>
        <p className="text-sm text-gray-500 mb-6">
          Toggle email alerts to be notified when new listings match your saved search criteria. Email alerts are
          sent to{' '}
          <span className="font-medium text-gray-700">{user.email ?? COMPANY_INFO.emails.support}</span>.
        </p>

        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : searches.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-gray-200 rounded-xl">
            <p className="text-gray-500 mb-3">You have no saved searches yet.</p>
            <Link href="/explore" className="text-sm text-[#1B5E3B] hover:underline">
              Browse listings and save a search
            </Link>
          </div>
        ) : (
          <ul className="space-y-3">
            {searches.map((search) => {
              const criteria = parseCriteria(search.criteriaJson);
              const alertEnabled = criteria.alertEnabled ?? false;
              const label = formatCriteria(criteria);
              const isUpdating = updating === search.id;

              return (
                <li
                  key={search.id}
                  className="flex items-center justify-between gap-4 border border-gray-200 rounded-xl px-5 py-4"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 truncate">{label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Saved {new Date(search.createdAt).toLocaleDateString('en-KE')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleAlert(search)}
                      disabled={isUpdating}
                      aria-label={alertEnabled ? 'Disable email alerts for this search' : 'Enable email alerts for this search'}
                      title={alertEnabled ? 'Alerts on — click to disable' : 'Alerts off — click to enable'}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 ${
                        alertEnabled
                          ? 'bg-[#1B5E3B] border-[#1B5E3B] text-white hover:bg-[#174d30]'
                          : 'bg-white border-gray-200 text-gray-500 hover:border-[#1B5E3B] hover:text-[#1B5E3B]'
                      }`}
                    >
                      {alertEnabled ? <Bell size={13} /> : <BellOff size={13} />}
                      {alertEnabled ? 'Alerts on' : 'Alerts off'}
                    </button>
                    <button
                      onClick={() => deleteSearch(search.id)}
                      disabled={isUpdating}
                      aria-label={`Delete search "${label}"`}
                      className="p-2 text-gray-400 hover:text-red-600 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
