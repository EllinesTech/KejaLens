'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface Listing {
  id: string;
  title: string;
  slug: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  createdAt: string;
}

export default function MyListingsPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/listings');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/listings`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setListings(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [user]);

  const statusColor: Record<string, string> = {
    PUBLISHED: 'bg-primary/10 text-primary',
    PENDING_REVIEW: 'bg-amber-100 text-amber-800',
    DRAFT: 'bg-surface text-ink-secondary',
    PAUSED: 'bg-orange-100 text-orange-800',
    REJECTED: 'bg-red-100 text-red-700',
    ARCHIVED: 'bg-surface text-muted',
  };

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-ink">My Listings</h1>
          <Link
            href="/post-property"
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-hover"
          >
            + New Listing
          </Link>
        </div>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : listings.length === 0 ? (
          <p className="text-ink-secondary">
            No listings yet.{' '}
            <Link href="/post-property" className="text-primary underline">
              Post your first property.
            </Link>
          </p>
        ) : (
          <div className="space-y-3">
            {listings.map((l) => (
              <div
                key={l.id}
                className="border border-surface rounded-lg p-4 flex justify-between items-center"
              >
                <div>
                  <Link
                    href={`/account/listings?id=${l.id}`}
                    className="font-medium text-ink hover:text-primary"
                  >
                    {l.title}
                  </Link>
                  <p className="text-sm text-muted">
                    {l.county} · {l.currency} {parseFloat(l.priceAmount).toLocaleString('en-KE')}
                  </p>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded ${statusColor[l.status] ?? 'bg-surface text-ink-secondary'}`}
                >
                  {l.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
