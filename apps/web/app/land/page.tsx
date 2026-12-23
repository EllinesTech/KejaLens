'use client';

import React, { Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { FilterPanel, FilterValues } from '../../components/search/FilterPanel';
import { PropertyGrid } from '../../components/property/PropertyGrid';
import { Button } from '../../components/ui/Button';
import type { PropertyCardProps } from '../../components/property/PropertyCard';
import { filterListings } from '../../lib/filter';
import { SlidersHorizontal, X } from 'lucide-react';

const demoProperties: PropertyCardProps[] = [
  {
    id: 'prop-5acre-limuru',
    slug: '5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: 'https://images.unsplash.com/photo-1416331108676-a22ccb276e35?w=800&q=80',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    subArea: 'Limuru',
    lat: -1.111,
    lng: 36.64,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-2acre-thika',
    slug: '2acre-thika-kiambu',
    title: '2-Acre Plot, Thika',
    imageUrl: 'https://images.unsplash.com/photo-1448630360428-65456885c650?w=800&q=80',
    category: 'LAND',
    priceAmount: '4800000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Thika',
    subArea: 'Thika Town',
    lat: -1.045,
    lng: 37.09,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-halfacre-ruiru',
    slug: 'halfacre-ruiru-kiambu',
    title: '0.5-Acre Residential Plot, Ruiru',
    imageUrl: 'https://images.unsplash.com/photo-1590274853856-f22d5ee3d228?w=800&q=80',
    category: 'LAND',
    priceAmount: '2200000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Ruiru',
    subArea: 'Ruiru',
    lat: -1.05,
    lng: 36.97,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-10acre-kajiado',
    slug: '10acre-kajiado',
    title: '10-Acre Farm Land, Kajiado',
    imageUrl: 'https://images.unsplash.com/photo-1565536421961-1b571de2c20e?w=800&q=80',
    category: 'LAND',
    priceAmount: '18500000',
    currency: 'KES',
    county: 'Kajiado',
    locality: 'Kitengela',
    subArea: 'Kajiado East',
    lat: -1.857,
    lng: 36.94,
    status: 'PUBLISHED',
  },
];

function LandContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filters: FilterValues = {
    selectedCategory: (searchParams.get('category') as FilterValues['selectedCategory']) || '',
    selectedCounty: searchParams.get('county') || '',
    selectedSubArea: searchParams.get('subArea') || '',
    minPrice: searchParams.get('minPrice') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    minBedrooms: searchParams.get('minBedrooms') || '',
  };

  function handleFilterChange(updated: Partial<FilterValues>) {
    const next = { ...filters, ...updated };
    const params = new URLSearchParams();
    if (next.selectedCategory) params.set('category', next.selectedCategory);
    if (next.selectedCounty) params.set('county', next.selectedCounty);
    if (next.selectedSubArea) params.set('subArea', next.selectedSubArea);
    if (next.minPrice) params.set('minPrice', next.minPrice);
    if (next.maxPrice) params.set('maxPrice', next.maxPrice);
    if (next.minBedrooms) params.set('minBedrooms', next.minBedrooms);
    const qs = params.toString();
    router.replace(pathname + (qs ? '?' + qs : ''));
  }

  const visibleProperties = filterListings(demoProperties, filters);

  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative py-24 overflow-hidden">
          <Image
            src="https://images.unsplash.com/photo-1416331108676-a22ccb276e35?w=800&q=80"
            alt="Open countryside land parcels ready for development in Kenya"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">Plots, farms & parcels</span>
            <h1 className="font-serif text-4xl text-white mb-3">Land for Sale</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Discover agricultural, residential and commercial land parcels across Kenya&apos;s 47 counties.
            </p>
          </div>
        </section>

        {/* Content */}
        <section className="bg-background py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-6 lg:hidden">
              <p className="text-sm text-ink-secondary">{visibleProperties.length} properties</p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setSidebarOpen((v) => !v)}
              >
                {sidebarOpen ? <X size={16} /> : <SlidersHorizontal size={16} />}
                {sidebarOpen ? 'Close' : 'Filters'}
              </Button>
            </div>

            <div className="flex gap-8">
              <aside className={['w-72 shrink-0', sidebarOpen ? 'block' : 'hidden', 'lg:block'].join(' ')}>
                <FilterPanel {...filters} onChange={handleFilterChange} />
              </aside>
              <div className="flex-1 min-w-0">
                {visibleProperties.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <p className="text-ink-secondary text-sm">No properties match your filters.</p>
                    <button
                      type="button"
                      onClick={() => router.replace(pathname)}
                      className="mt-4 text-sm text-primary hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="hidden lg:block text-sm text-ink-secondary mb-4">
                      {visibleProperties.length} {visibleProperties.length === 1 ? 'property' : 'properties'}
                    </p>
                    <PropertyGrid properties={visibleProperties} columns={3} />
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export default function LandPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-ink-secondary text-sm">Loading…</p>
      </div>
    }>
      <LandContent />
    </Suspense>
  );
}
