'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { PaymentFlow } from './PaymentFlow';

interface Subscription {
  id: string;
  status: string;
  startsAt: string;
  expiresAt: string;
  package: {
    name: string;
    code: string;
    listingQuota: number;
    listingDurationDays: number;
    entitlements: string[];
    priceKes: string;
  };
}

export default function SubscriptionPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/subscription');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/subscription`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then(setSub)
      .catch(() => setSub(null))
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-6">My Subscription</h1>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : !sub ? (
          <div>
            <p className="text-ink-secondary mb-4">You do not have an active subscription.</p>
            <PaymentFlow onDone={() => {
              // Reload subscription after payment confirmed
              if (user) {
                fetch(`${getEnv().NEXT_PUBLIC_API_URL}/me/subscription`, { credentials: 'include' })
                  .then((r) => (r.ok ? r.json() : null))
                  .then(setSub)
                  .catch(() => setSub(null));
              }
            }} />
          </div>
        ) : (
          <div className="border border-surface rounded-xl p-6">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-xl font-semibold text-ink">{sub.package.name}</h2>
                <p className="text-sm text-muted mt-0.5">
                  KES {parseFloat(sub.package.priceKes).toLocaleString('en-KE')} / period
                </p>
              </div>
              <span
                className={`text-xs font-medium px-2 py-1 rounded ${sub.status === 'ACTIVE' ? 'bg-primary/10 text-primary' : 'bg-surface text-ink-secondary'}`}
              >
                {sub.status}
              </span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted">Listing quota</dt>
                <dd className="font-medium text-ink">{sub.package.listingQuota} listings</dd>
              </div>
              <div>
                <dt className="text-muted">Listing duration</dt>
                <dd className="font-medium text-ink">
                  {sub.package.listingDurationDays} days
                </dd>
              </div>
              <div>
                <dt className="text-muted">Expires</dt>
                <dd className="font-medium text-ink">
                  {new Date(sub.expiresAt).toLocaleDateString('en-KE')}
                </dd>
              </div>
            </dl>
            <div className="mt-4">
              <h3 className="text-sm font-medium text-ink-secondary mb-1">Entitlements</h3>
              <ul className="flex flex-wrap gap-2">
                {sub.package.entitlements.map((e) => (
                  <li key={e} className="text-xs bg-surface text-ink-secondary px-2 py-0.5 rounded">
                    {e}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </>
  );
}
