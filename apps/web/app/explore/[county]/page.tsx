import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import { COUNTY_NAMES } from '../../../lib/counties';
import { getCanonicalListings } from '../../../lib/listings';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ county: string }>;
}

function decodeCounty(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, ' ');
}

function normalise(s: string) {
  return s.toLowerCase().trim();
}

export async function generateStaticParams() {
  return COUNTY_NAMES.map((county) => ({
    county: encodeURIComponent(county.toLowerCase().replace(/\s+/g, '-')),
  }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { county } = await params;
  const name = decodeCounty(county);
  return {
    title: `Properties in ${name} | KejaLens`,
    description: `Browse property listings in ${name} County — rentals, sales, land and commercial spaces.`,
  };
}

export default async function CountyPage({ params }: PageProps) {
  const { county: countySlug } = await params;
  const countyName = decodeCounty(countySlug);

  const matched = COUNTY_NAMES.find((c) => normalise(c) === normalise(countyName));
  if (!matched) notFound();

  const all = getCanonicalListings();
  const listings = all.filter(
    (l) => l.status === 'PUBLISHED' && normalise(l.county) === normalise(matched),
  );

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

  return (
    <>
      <Navbar />
      <main>
        <section className="bg-gradient-to-b from-night to-night-deep py-20 text-center">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Location Guide</span>
            <h1 className="font-serif text-4xl text-white mb-3">{matched} County</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              {listings.length} active {listings.length === 1 ? 'listing' : 'listings'} available
            </p>
          </div>
        </section>

        <section className="bg-background py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Price range summary */}
            <div className="rounded-xl border border-border bg-surface p-6 mb-8">
              <h2 className="text-lg font-semibold text-ink mb-2">Asking Price Range</h2>
              <p className="text-2xl font-bold text-primary mb-1">
                {fmt(minPrice)} – {fmt(maxPrice)}
              </p>
              {/* 16.3 — data source metadata */}
              <p className="text-sm text-ink-secondary">
                Based on {listings.length} active {listings.length === 1 ? 'listing' : 'listings'} ·
                Last updated {today}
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
