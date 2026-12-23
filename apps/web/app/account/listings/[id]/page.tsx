'use client';
import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '../../../../lib/auth-context';
import { Navbar } from '../../../../components/layout/Navbar';
import { Footer } from '../../../../components/layout/Footer';

interface ListingDetail {
  id: string;
  title: string;
  status: string;
  slug: string;
  stats?: { views: number; enquiries: number; saves: number };
  enquiries?: Array<{ id: string; senderEmail: string; message: string; createdAt: string; status: string }>;
}

export default function ListingDetailPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/listings');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user || !id) return;
    Promise.all([
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/me/listings/${id}`, { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)),
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/me/listings/${id}/enquiries`, { credentials: 'include' }).then((r) => (r.ok ? r.json() : [])),
      fetch(`${process.env.NEXT_PUBLIC_API_URL}/me/listings/${id}/analytics`, { credentials: 'include' }).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([detail, enquiries, stats]) => {
        if (detail) setListing({ ...detail, enquiries: Array.isArray(enquiries) ? enquiries : enquiries.items ?? [], stats });
      })
      .catch(() => setListing(null))
      .finally(() => setLoading(false));
  }, [user, id]);

  if (isLoading || !user) return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        {loading ? (
          <p className="text-gray-500">Loading…</p>
        ) : !listing ? (
          <p className="text-gray-600">Listing not found or you do not have permission to view it.</p>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900 mb-1">{listing.title}</h1>
            <span className="text-sm text-gray-500">Status: <strong>{listing.status}</strong></span>

            {listing.stats && (
              <div className="mt-4 grid grid-cols-3 gap-3">
                <StatCard label="Views" value={listing.stats.views} />
                <StatCard label="Enquiries" value={listing.stats.enquiries} />
                <StatCard label="Saves" value={listing.stats.saves} />
              </div>
            )}

            {listing.enquiries && listing.enquiries.length > 0 && (
              <div className="mt-8">
                <h2 className="text-lg font-semibold text-gray-900 mb-3">Enquiries</h2>
                <ul className="space-y-3">
                  {listing.enquiries.map((e) => (
                    <li key={e.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium text-gray-800">{e.senderEmail}</span>
                        <span className="text-xs text-gray-400">{new Date(e.createdAt).toLocaleDateString('en-KE')}</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1 line-clamp-3">{e.message}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="border border-gray-200 rounded-lg p-3 text-center">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}
