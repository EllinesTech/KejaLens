'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface SavedListing {
  listingId: string;
  listing?: {
    id: string;
    title: string;
    slug: string;
    county: string;
    priceAmount: string;
    currency: string;
  };
}

export default function SavedPropertiesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState<SavedListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/saved');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/saved-properties`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setSaved(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setSaved([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-6">Saved Properties</h1>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : saved.length === 0 ? (
          <p className="text-muted">
            You have not saved any properties yet. Browse{' '}
            <Link href="/explore" className="text-primary underline">
              listings
            </Link>
            .
          </p>
        ) : (
          <ul className="space-y-3">
            {saved.map((s) => (
              <li key={s.listingId} className="border border-surface rounded-lg p-4">
                {s.listing ? (
                  <Link
                    href={`/properties/${s.listing.slug}`}
                    className="font-medium text-ink hover:text-primary"
                  >
                    {s.listing.title}
                  </Link>
                ) : (
                  <span className="text-muted">Listing #{s.listingId}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
