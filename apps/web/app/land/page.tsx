'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { FilterPanel, FilterValues, applyFilters } from '../../components/search/FilterPanel';
import { PropertyGrid } from '../../components/property/PropertyGrid';
import { Button } from '../../components/ui/Button';
import type { PropertyCardProps } from '../../components/property/PropertyCard';
import { SlidersHorizontal, X } from 'lucide-react';

const properties: PropertyCardProps[] = [
  {
    id: 'prop-5acre-limuru',
    slug: '5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: '/images/properties/land-field.jpg',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-2acre-thika',
    slug: '2acre-thika-kiambu',
    title: '2-Acre Plot, Thika',
    imageUrl: '/images/properties/land.jpg',
    category: 'LAND',
    priceAmount: '4800000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Thika',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-halfacre-ruiru',
    slug: 'halfacre-ruiru-kiambu',
    title: '0.5-Acre Residential Plot, Ruiru',
    imageUrl: '/images/properties/land-plot.jpg',
    category: 'LAND',
    priceAmount: '2200000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Ruiru',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-10acre-kajiado',
    slug: '10acre-kajiado',
    title: '10-Acre Farm Land, Kajiado',
    imageUrl: '/images/properties/farm-land.jpg',
    category: 'LAND',
    priceAmount: '18500000',
    currency: 'KES',
    county: 'Kajiado',
    locality: 'Kitengela',
    status: 'PUBLISHED',
  },
];

export default function LandPage() {
  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: 'LAND',
    selectedCounty: '',
    selectedSubArea: '',
    minPrice: '',
    maxPrice: '',
    minBedrooms: '',
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const visibleProperties = applyFilters(properties, filters);

  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative py-24">
          <Image
            src="/images/properties/land.jpg"
            alt="Land parcels across Kenya"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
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
                <FilterPanel {...filters} onChange={(u) => setFilters((f) => ({ ...f, ...u }))} />
              </aside>
              <div className="flex-1 min-w-0">
                <PropertyGrid properties={visibleProperties} columns={3} />
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
