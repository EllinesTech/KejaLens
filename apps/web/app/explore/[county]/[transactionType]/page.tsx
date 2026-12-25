import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Navbar } from '../../../../components/layout/Navbar';
import { Footer } from '../../../../components/layout/Footer';
import { PropertyGrid } from '../../../../components/property/PropertyGrid';
import { COUNTY_NAMES } from '../../../../lib/counties';
import { getCanonicalListings } from '../../../../lib/listings';

export const revalidate = 3600;

// Transaction type slugs and their display labels / category filter values
const TRANSACTION_TYPES: Record<string, { label: string; category: string }> = {
  'for-sale': { label: 'For Sale', category: 'SALE' },
  'for-rent': { label: 'For Rent', category: 'RENTAL' },
  'short-stay': { label: 'Short Stay', category: 'SHORT_STAY' },
  commercial: { label: 'Commercial', category: 'COMMERCIAL' },
  land: { label: 'Land', category: 'LAND' },
  developments: { label: 'New Developments', category: 'DEVELOPMENT' },
};

interface PageProps {
  params: Promise<{ county: string; transactionType: string }>;
}

function decodeSlug(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, ' ');
}

function normalise(s: string): string {
  return s.toLowerCase().trim();
}

export async function generateStaticParams(): Promise<
  { county: string; transactionType: string }[]
> {
  const paths: { county: string; transactionType: string }[] = [];
  for (const countyName of COUNTY_NAMES) {
    const countySlug = encodeURIComponent(countyName.toLowerCase().replace(/\s+/g, '-'));
    for (const txType of Object.keys(TRANSACTION_TYPES)) {
      paths.push({ county: countySlug, transactionType: txType });
    }
  }
  return paths;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { county, transactionType } = await params;
  const countyName = decodeSlug(county);
  const txInfo = TRANSACTION_TYPES[transactionType];
  if (!txInfo) {
    return { title: 'Properties | KejaLens' };
  }
  const canonicalUrl = `https://www.kejalens.co.ke/explore/${county}/${transactionType}`;
  return {
    title: `${txInfo.label} Properties in ${countyName} | KejaLens`,
    description: `Browse ${txInfo.label.toLowerCase()} properties in ${countyName} County — search by price, bedrooms and location on KejaLens.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${txInfo.label} Properties in ${countyName} | KejaLens`,
      description: `Browse ${txInfo.label.toLowerCase()} properties in ${countyName} County.`,
      url: canonicalUrl,
      siteName: 'KejaLens',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${txInfo.label} Properties in ${countyName} | KejaLens`,
      description: `Browse ${txInfo.label.toLowerCase()} properties in ${countyName} County.`,
    },
  };
}

export default async function CountyTransactionPage({ params }: PageProps) {
  const { county: countySlug, transactionType } = await params;
  const countyName = decodeSlug(countySlug);

  const txInfo = TRANSACTION_TYPES[transactionType];
  if (!txInfo) notFound();

  const matchedCounty = COUNTY_NAMES.find((c) => normalise(c) === normalise(countyName));
  if (!matchedCounty) notFound();

  const all = getCanonicalListings();
  const listings = all.filter(
    (l) =>
      l.status === 'PUBLISHED' &&
      normalise(l.county) === normalise(matchedCounty) &&
      l.category === txInfo.category,
  );

  // Only serve pages with ≥ 5 listings
  if (listings.length < 5) notFound();

  const prices = listings
    .map((l) => Number(l.priceAmount))
    .filter((p) => !isNaN(p) && p > 0)
    .sort((a, b) => a - b);

  const minPrice = prices[0] ?? 0;
  const maxPrice = prices[prices.length - 1] ?? 0;
  const today = new Date().toLocaleDateString('en-KE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  function fmt(n: number) {
    return `KES ${n.toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;
  }

  const canonicalUrl = `https://www.kejalens.co.ke/explore/${countySlug}/${transactionType}`;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.kejalens.co.ke/' },
      {
        '@type': 'ListItem',
        position: 2,
        name: matchedCounty,
        item: `https://www.kejalens.co.ke/explore/${countySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: txInfo.label,
        item: canonicalUrl,
      },
    ],
  };

  return (
    <>
      <Navbar />
      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />

        <section className="bg-gradient-to-b from-night to-night-deep py-20 text-center">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">
              <a
                href={`/explore/${countySlug}`}
                className="hover:underline text-white/60"
              >
                {matchedCounty}
              </a>
              {' › '}
            </span>
            <h1 className="font-serif text-4xl text-white mb-3">
              {txInfo.label} in {matchedCounty}
            </h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              {listings.length} active {listings.length === 1 ? 'listing' : 'listings'} available
            </p>
          </div>
        </section>

        <section className="bg-background py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Price summary */}
            <div className="rounded-xl border border-border bg-surface p-6 mb-8">
              <h2 className="text-lg font-semibold text-ink mb-2">Asking Price Range</h2>
              <p className="text-2xl font-bold text-primary mb-1">
                {fmt(minPrice)} – {fmt(maxPrice)}
              </p>
              <p className="text-sm text-ink-secondary">
                Based on {listings.length} active{' '}
                {listings.length === 1 ? 'listing' : 'listings'} · Last updated {today}
              </p>
            </div>

            <PropertyGrid properties={listings} columns={3} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
