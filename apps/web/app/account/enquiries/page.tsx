'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface Enquiry {
  id: string;
  listingId: string;
  message: string;
  status: string;
  createdAt: string;
  listing?: { title: string; slug: string };
}

export default function EnquiriesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/enquiries');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/enquiries`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setEnquiries(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setEnquiries([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">My Enquiries</h1>
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : enquiries.length === 0 ? (
          <p className="text-gray-500">No enquiries sent yet.</p>
        ) : (
          <ul className="space-y-3">
            {enquiries.map((e) => (
              <li key={e.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-gray-900">
                      {e.listing?.title ?? `Listing #${e.listingId}`}
                    </p>
                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{e.message}</p>
                  </div>
                  <span className="text-xs text-gray-400 ml-4 shrink-0">
                    {new Date(e.createdAt).toLocaleDateString('en-KE')}
                  </span>
                </div>
                <span className="inline-block mt-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {e.status}
                </span>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
