'use client';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, XCircle } from 'lucide-react';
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
  const { properties, remove, clear } = useCompareStore();

  if (properties.length === 0) {
    return (
      <>
        <Navbar />
        <main className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
          <p className="text-gray-500 text-lg">No properties selected for comparison.</p>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 text-sm text-[#1B5E3B] hover:underline"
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
          <h1 className="text-2xl font-bold text-gray-900">Compare Properties</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={clear}
              className="text-sm text-gray-500 hover:text-gray-700 underline"
            >
              Clear all
            </button>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-sm text-[#1B5E3B] hover:underline"
            >
              <ArrowLeft size={14} />
              Back to listings
            </Link>
          </div>
        </div>

        {/* Mobile: stacked cards */}
        <div className="md:hidden space-y-6">
          {properties.map((p) => (
            <div key={p.id} className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="relative h-48 w-full">
                <Image src={p.imageUrl} alt={p.title} fill className="object-cover" sizes="100vw" />
                <button
                  onClick={() => remove(p.id)}
                  aria-label={`Remove ${p.title}`}
                  className="absolute top-2 right-2 bg-white/90 rounded-full p-1 text-gray-500 hover:text-red-600"
                >
                  <XCircle size={18} />
                </button>
              </div>
              <div className="p-4">
                <Link
                  href={`/properties/${p.slug}`}
                  className="font-semibold text-gray-900 hover:text-[#1B5E3B] line-clamp-2"
                >
                  {p.title}
                </Link>
                <dl className="mt-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Price</dt>
                    <dd className="font-medium text-[#1B5E3B]">
                      {p.currency} {formatPrice(p.priceAmount)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Category</dt>
                    <dd>{categoryLabels[p.category] ?? p.category}</dd>
                  </div>
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">County</dt>
                    <dd>{p.county}</dd>
                  </div>
                  {p.bedrooms !== undefined && (
                    <div className="flex justify-between text-sm">
                      <dt className="text-gray-500">Bedrooms</dt>
                      <dd>{p.bedrooms}</dd>
                    </div>
                  )}
                  {p.bathrooms !== undefined && (
                    <div className="flex justify-between text-sm">
                      <dt className="text-gray-500">Bathrooms</dt>
                      <dd>{p.bathrooms}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <dt className="text-gray-500">Status</dt>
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
              </div>
            </div>
          ))}
        </div>

        {/* Desktop: side-by-side table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="text-left text-sm font-medium text-gray-500 py-3 pr-6 w-32">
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
                      <button
                        onClick={() => remove(p.id)}
                        aria-label={`Remove ${p.title}`}
                        className="absolute top-2 right-2 bg-white/90 rounded-full p-1 text-gray-500 hover:text-red-600"
                      >
                        <XCircle size={16} />
                      </button>
                      <Link
                        href={`/properties/${p.slug}`}
                        className="mt-2 block text-sm font-semibold text-gray-900 hover:text-[#1B5E3B] line-clamp-2 text-left"
                      >
                        {p.title}
                      </Link>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ label, key }) => (
                <tr key={key} className="border-t border-gray-100">
                  <td className="py-3 pr-6 text-sm font-medium text-gray-500 align-top">{label}</td>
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
                      <td key={p.id} className="py-3 px-4 text-sm text-gray-800 align-top">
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
