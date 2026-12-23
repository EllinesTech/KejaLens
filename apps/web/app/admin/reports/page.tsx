'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface FraudReport {
  id: string;
  target: string;
  targetListingId?: string;
  targetUserId?: string;
  category: string;
  details: string;
  status: string;
  createdAt: string;
}

export default function AdminReportsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [reports, setReports] = useState<FraudReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin/reports');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user?.roles?.includes('ADMIN')) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/reports`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setReports(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setReports([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function takeAction(id: string, status: 'ACTIONED' | 'DISMISSED') {
    await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/reports/${id}/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Fraud Reports</h1>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : (
          <div className="space-y-3">
            {reports.length === 0 && <p className="text-gray-500">No reports.</p>}
            {reports.map((r) => (
              <div key={r.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-gray-900">
                      {r.category} — {r.target}
                    </p>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{r.details}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(r.createdAt).toLocaleDateString('en-KE')}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded ml-4 shrink-0 ${r.status === 'OPEN' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}
                  >
                    {r.status}
                  </span>
                </div>
                {r.status === 'OPEN' && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => takeAction(r.id, 'ACTIONED')}
                      className="text-xs text-emerald-700 border border-emerald-700 px-3 py-1 rounded hover:bg-emerald-50"
                    >
                      Action
                    </button>
                    <button
                      onClick={() => takeAction(r.id, 'DISMISSED')}
                      className="text-xs text-gray-600 border border-gray-300 px-3 py-1 rounded hover:bg-gray-50"
                    >
                      Dismiss
                    </button>
                  </div>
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
