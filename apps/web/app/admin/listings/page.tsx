'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface AdminListing {
  id: string;
  title: string;
  status: string;
  county: string;
  advertiserId: string;
  createdAt: string;
}

export default function AdminListingsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('PENDING_REVIEW');

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin/listings');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user?.roles?.includes('ADMIN')) return;
    setLoading(true);
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/listings?status=${statusFilter}`, {
      credentials: 'include',
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setListings(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [user, statusFilter]);

  async function action(id: string, endpoint: string, body: Record<string, string> = {}) {
    await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/listings/${id}/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    setListings((prev) => prev.filter((l) => l.id !== id));
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Listings</h1>
        <div className="mb-4 flex gap-2">
          {['PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'PAUSED', 'ARCHIVED'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`text-xs px-3 py-1 rounded-full border ${statusFilter === s ? 'bg-emerald-700 text-white border-emerald-700' : 'border-gray-300 text-gray-600 hover:bg-gray-50'}`}
            >
              {s}
            </button>
          ))}
        </div>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : (
          <div className="space-y-3">
            {listings.length === 0 && <p className="text-gray-500">No listings in this status.</p>}
            {listings.map((l) => (
              <div
                key={l.id}
                className="border border-gray-200 rounded-lg p-4 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium text-gray-900">{l.title}</p>
                  <p className="text-sm text-gray-500">
                    {l.county} · {new Date(l.createdAt).toLocaleDateString('en-KE')}
                  </p>
                </div>
                <div className="flex gap-2">
                  {l.status === 'PENDING_REVIEW' && (
                    <>
                      <button
                        onClick={() => action(l.id, 'publish')}
                        className="text-xs text-emerald-700 border border-emerald-700 px-3 py-1 rounded hover:bg-emerald-50"
                      >
                        Publish
                      </button>
                      <button
                        onClick={() =>
                          action(l.id, 'reject', { reason: prompt('Rejection reason:') ?? '' })
                        }
                        className="text-xs text-red-600 border border-red-500 px-3 py-1 rounded hover:bg-red-50"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {l.status === 'PUBLISHED' && (
                    <button
                      onClick={() => action(l.id, 'suspend')}
                      className="text-xs text-orange-600 border border-orange-500 px-3 py-1 rounded hover:bg-orange-50"
                    >
                      Suspend
                    </button>
                  )}
                  {l.status === 'PAUSED' && (
                    <button
                      onClick={() => action(l.id, 'reinstate')}
                      className="text-xs text-emerald-700 border border-emerald-700 px-3 py-1 rounded hover:bg-emerald-50"
                    >
                      Reinstate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
