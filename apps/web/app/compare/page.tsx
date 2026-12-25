'use client';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { useCompareStore } from '../../lib/compare-store';

const categoryLabels: Record<string, string> = {
  RENTAL: 'Rent',
  SALE: 'Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

function formatPrice(amount: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return num.toLocaleString('en-KE', { maximumFractionDigits: 0 });
}

const rows: { label: string; key: keyof import('../../lib/compare-store').CompareProperty }[] = [
  { label: 'Price', key: 'priceAmount' },
  { label: 'Category', key: 'category' },
  { label: 'County', key: 'county' },
  { label: 'Bedrooms', key: 'bedrooms' },
  { label: 'Bathrooms', key: 'bathrooms' },
  { label: 'Status', key: 'status' },
];

export default function ComparePage() {
  const router = useRouter();
  const { properties, remove, clear } = useCompareStore();

  function handleReplace(id: string) {
    router.push(`/search?replacing=${id}`);
  }

  if (properties.length === 0) {
    return (
      <>
        <Navbar />
        <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
          <p className="text-muted text-lg">No properties selected for comparison.</p>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            <ArrowLeft size={16} />
            Browse listings
          </Link>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-ink">Compare Properties</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={clear}
              className="text-sm text-muted hover:text-ink-secondary underline"
            >
              Clear all
            </button>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ArrowLeft size={14} />
              Back to listings
            </Link>
          </div>
        </div>

        {/* Mobile: stacked cards */}
        <div className="md:hidden space-y-6">
          {properties.map((p) => (
            <div key={p.id} className="border border-surface rounded-xl overflow-hidden">
              <div className="relative h-48 w-full">
                <Image src={p.imageUrl} alt={p.title} fill className="object-cover" sizes="100vw" />
                <button
                  onClick={() => remove(p.id)}
                  aria-label={`Remove ${p.title}`}
                  className="absolute top-2 right-2 bg-white/90 rounded-full p-1 text-muted hover:text-red-600"
                >
                  <XCircle size={18} />
                </button>
              </div>
              <div className="p-4">
                <Link
                  href={`/properties/${p.slug}`}
                  className="font-semibold text-ink hover:text-primary line-clamp-2"
                >
                  {p.title}
                </Link>
                <dl className="mt-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <dt className="text-muted">Price</dt>
                    <dd className="font-medium text-primary">
                      {p.currency} {formatPrice(p.priceAmount)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-muted">Category</dt>
                    <dd>{categoryLabels[p.category] ?? p.category}</dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-muted">County</dt>
                    <dd>{p.county}</dd>
                  </div>
                  {p.bedrooms !== undefined && (
                    <div className="flex justify-between text-sm">
                      <dt className="text-muted">Bedrooms</dt>
                      <dd>{p.bedrooms}</dd>
                    </div>
                  )}
                  {p.bathrooms !== undefined && (
                    <div className="flex justify-between text-sm">
                      <dt className="text-muted">Bathrooms</dt>
                      <dd>{p.bathrooms}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <dt className="text-muted">Status</dt>
                    <dd>
                      {p.status === 'PUBLISHED' ? (
                        <span className="inline-flex items-center gap-1 text-green-600">
                          <CheckCircle size={13} /> Available
                        </span>
                      ) : (
                        p.status
                      )}
                    </dd>
                  </div>
                </dl>
                {/* Mobile: Remove + Replace actions */}
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => remove(p.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-surface text-xs font-medium text-muted hover:border-red-300 hover:text-red-600 transition-colors"
                  >
                    <XCircle size={13} />
                    Remove
                  </button>
                  <button
                    onClick={() => handleReplace(p.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-surface text-xs font-medium text-ink-secondary hover:border-primary hover:text-primary transition-colors"
                  >
                    <RefreshCw size={13} />
                    Replace
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: side-by-side table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left text-sm font-medium text-muted py-3 pr-6 w-32">
                  &nbsp;
                </th>
                {properties.map((p) => (
                  <th key={p.id} className="py-3 px-4 align-top min-w-[220px]">
                    <div className="relative">
                      <div className="relative h-40 rounded-lg overflow-hidden">
                        <Image
                          src={p.imageUrl}
                          alt={p.title}
                          fill
                          className="object-cover"
                          sizes="220px"
                        />
                      </div>
                      <Link
                        href={`/properties/${p.slug}`}
                        className="mt-2 block text-sm font-semibold text-ink hover:text-primary line-clamp-2 text-left"
                      >
                        {p.title}
                      </Link>
                      {/* Desktop: Remove + Replace buttons per column */}
                      <div className="mt-2 flex gap-1.5">
                        <button
                          onClick={() => remove(p.id)}
                          aria-label={`Remove ${p.title}`}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-surface text-xs text-muted hover:border-red-300 hover:text-red-600 transition-colors"
                        >
                          <XCircle size={12} />
                          Remove
                        </button>
                        <button
                          onClick={() => handleReplace(p.id)}
                          aria-label={`Replace ${p.title}`}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-surface text-xs text-ink-secondary hover:border-primary hover:text-primary transition-colors"
                        >
                          <RefreshCw size={12} />
                          Replace
                        </button>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, key }) => (
                <tr key={key} className="border-t border-surface">
                  <td className="py-3 pr-6 text-sm font-medium text-muted align-top">{label}</td>
                  {properties.map((p) => {
                    let value: React.ReactNode = p[key] !== undefined ? String(p[key]) : '—';
                    if (key === 'priceAmount') {
                      value = `${p.currency} ${formatPrice(p.priceAmount)}`;
                    } else if (key === 'category') {
                      value = categoryLabels[p.category] ?? p.category;
                    } else if (key === 'status') {
                      value =
                        p.status === 'PUBLISHED' ? (
                          <span className="inline-flex items-center gap-1 text-green-600 text-sm">
                            <CheckCircle size={13} /> Available
                          </span>
                        ) : (
                          p.status
                        );
                    }
                    return (
                      <td key={p.id} className="py-3 px-4 text-sm text-ink align-top">
                        {value}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
      <Footer />
    </>
  );
}
