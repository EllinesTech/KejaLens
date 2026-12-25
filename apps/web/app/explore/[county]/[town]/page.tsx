import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Navbar } from '../../../../components/layout/Navbar';
import { Footer } from '../../../../components/layout/Footer';
import { PropertyGrid } from '../../../../components/property/PropertyGrid';
import { COUNTY_NAMES, KENYA_COUNTIES } from '../../../../lib/counties';
import { getCanonicalListings } from '../../../../lib/listings';

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ county: string; town: string }>;
}

function decodeSlug(slug: string): string {
  return decodeURIComponent(slug).replace(/-/g, ' ');
}

function normalise(s: string) {
  return s.toLowerCase().trim();
}

export async function generateStaticParams() {
  const paths: { county: string; town: string }[] = [];
  for (const countyName of COUNTY_NAMES) {
    const countySlug = encodeURIComponent(countyName.toLowerCase().replace(/\s+/g, '-'));
    const towns = KENYA_COUNTIES[countyName] ?? [];
    for (const town of towns.slice(0, 20)) {
      paths.push({
        county: countySlug,
        town: encodeURIComponent(town.toLowerCase().replace(/\s+/g, '-')),
      });
    }
  }
  return paths;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { county, town } = await params;
  const countyName = decodeSlug(county);
  const townName = decodeSlug(town);
  return {
    title: `Properties in ${townName}, ${countyName} | KejaLens`,
    description: `Browse property listings in ${townName}, ${countyName} — rentals, sales, land and commercial spaces.`,
  };
}

export default async function TownPage({ params }: PageProps) {
  const { county: countySlug, town: townSlug } = await params;
  const countyName = decodeSlug(countySlug);
  const townName = decodeSlug(townSlug);

  const matchedCounty = COUNTY_NAMES.find((c) => normalise(c) === normalise(countyName));
  if (!matchedCounty) notFound();

  const all = getCanonicalListings();
  const listings = all.filter((l) => {
    if (l.status !== 'PUBLISHED') return false;
    if (normalise(l.county) !== normalise(matchedCounty)) return false;
    const area = l.locality ?? '';
    const sub = l.subArea ?? '';
    return (
      normalise(area) === normalise(townName) || normalise(sub) === normalise(townName)
    );
  });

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
            <span className="section-kicker block mb-2">
              <a href={`/explore/${countySlug}`} className="hover:underline text-white/60">
                {matchedCounty}
              </a>
              {' › '}
            </span>
            <h1 className="font-serif text-4xl text-white mb-3">{townName}</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              {listings.length} active {listings.length === 1 ? 'listing' : 'listings'} in{' '}
              {townName}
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
