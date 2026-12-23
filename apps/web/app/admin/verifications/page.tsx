'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface VerificationRecord {
  id: string;
  subjectUserId: string;
  level: string;
  status: string;
  createdAt: string;
}

export default function AdminVerificationsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [records, setRecords] = useState<VerificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace('/login?next=/admin/verifications');
      else if (!user.roles?.includes('ADMIN')) router.replace('/account');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user?.roles?.includes('ADMIN')) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/verifications`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setRecords(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [user]);

  async function decide(id: string, action: 'approve' | 'reject') {
    const reason = action === 'reject' ? prompt('Rejection reason:') : undefined;
    await fetch(`${getEnv().NEXT_PUBLIC_API_URL}/admin/verifications/${id}/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ reason }),
    });
    setRecords((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: action === 'approve' ? 'IDENTITY_VERIFIED' : 'REJECTED' } : r,
      ),
    );
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Verifications</h1>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : (
          <div className="space-y-3">
            {records.length === 0 && <p className="text-gray-500">No pending verifications.</p>}
            {records.map((r) => (
              <div
                key={r.id}
                className="border border-gray-200 rounded-lg p-4 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium text-gray-900">User: {r.subjectUserId}</p>
                  <p className="text-sm text-gray-500">
                    {r.level} · {r.status} · {new Date(r.createdAt).toLocaleDateString('en-KE')}
                  </p>
                </div>
                {(r.status === 'UNVERIFIED' || r.status === 'OWNERSHIP_PENDING') && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => decide(r.id, 'approve')}
                      className="text-xs text-emerald-700 border border-emerald-700 px-3 py-1 rounded hover:bg-emerald-50"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => decide(r.id, 'reject')}
                      className="text-xs text-red-600 border border-red-500 px-3 py-1 rounded hover:bg-red-50"
                    >
                      Reject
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
