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
    id: 'prop-beachfront-diani',
    slug: 'beachfront-diani-kwale',
    title: 'Beachfront Cottage, Diani',
    imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
    category: 'SHORT_STAY',
    priceAmount: '12000',
    currency: 'KES',
    county: 'Kwale',
    locality: 'Diani',
    subArea: 'Msambweni',
    lat: -4.283,
    lng: 39.596,
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-studio-airbnb-kilimani',
    slug: 'studio-airbnb-kilimani',
    title: 'Modern Studio, Kilimani',
    imageUrl: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=800&q=80',
    category: 'SHORT_STAY',
    priceAmount: '4500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    subArea: 'Kilimani',
    lat: -1.2921,
    lng: 36.784,
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-lakeside-kisumu',
    slug: 'lakeside-kisumu',
    title: 'Lakeside Retreat, Kisumu',
    imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800&q=80',
    category: 'SHORT_STAY',
    priceAmount: '8000',
    currency: 'KES',
    county: 'Kisumu',
    locality: 'Milimani',
    subArea: 'Kisumu Central',
    lat: -0.1022,
    lng: 34.76,
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-serviced-apt-upperhill',
    slug: 'serviced-apt-upperhill',
    title: 'Serviced Apartment, Upper Hill',
    imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80',
    category: 'SHORT_STAY',
    priceAmount: '7500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Upper Hill',
    subArea: 'Kibra',
    lat: -1.2921,
    lng: 36.81,
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
];

function ShortStayContent() {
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
            src="https://images.unsplash.com/photo-1484154218962-a197022b5858?w=800&q=80"
            alt="Bright furnished short-stay apartment interior in Kenya"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">Nightly &amp; weekly stays</span>
            <h1 className="font-serif text-4xl text-white mb-3">Short Stay</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Furnished apartments, cottages and serviced units for nightly and weekly stays across Kenya.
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

export default function ShortStayPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-ink-secondary text-sm">Loading…</p>
      </div>
    }>
      <ShortStayContent />
    </Suspense>
  );
}
