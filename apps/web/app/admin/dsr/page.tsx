'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface DsRequest {
  id: string;
  userId: string;
  type: string;
  status: string;
  details?: string;
  createdAt?: string;
}

export default function AdminDsrPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<DsRequest[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin/dsr');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user?.roles?.includes('ADMIN')) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/dsr`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRequests(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setRequests([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function complete(id: string) {
    await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/dsr/${id}/complete`, {
      method: 'POST',
      credentials: 'include',
    });
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'COMPLETED' } : r)));
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Data Subject Requests (DSR)</h1>
        <p className="text-gray-500 mb-6">
          Respond within 30 days. Deletion requests require anonymisation on completion.
        </p>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : (
          <div className="space-y-3">
            {requests.length === 0 && <p className="text-gray-500">No pending requests.</p>}
            {requests.map((r) => (
              <div
                key={r.id}
                className="border border-gray-200 rounded-lg p-4 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {r.type} — User {r.userId}
                  </p>
                  {r.details && <p className="text-sm text-gray-600 mt-1">{r.details}</p>}
                  <span
                    className={`inline-block mt-1 text-xs font-medium px-2 py-0.5 rounded ${r.status === 'RECEIVED' ? 'bg-amber-100 text-amber-700' : r.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}
                  >
                    {r.status}
                  </span>
                </div>
                {r.status === 'RECEIVED' && (
                  <button
                    onClick={() => complete(r.id)}
                    className="text-xs text-emerald-700 border border-emerald-700 px-3 py-1 rounded hover:bg-emerald-50"
                  >
                    Mark Complete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
