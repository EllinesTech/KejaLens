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
    id: 'prop-beachfront-diani',
    slug: 'beachfront-diani-kwale',
    title: 'Beachfront Cottage, Diani',
    imageUrl: '/images/properties/beach-cottage.jpg',
    category: 'SHORT_STAY',
    priceAmount: '12000',
    currency: 'KES',
    county: 'Kwale',
    locality: 'Diani',
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-studio-airbnb-kilimani',
    slug: 'studio-airbnb-kilimani',
    title: 'Modern Studio, Kilimani',
    imageUrl: '/images/properties/luxury-apartment.jpg',
    category: 'SHORT_STAY',
    priceAmount: '4500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-lakeside-kisumu',
    slug: 'lakeside-kisumu',
    title: 'Lakeside Retreat, Kisumu',
    imageUrl: '/images/properties/lakeside.jpg',
    category: 'SHORT_STAY',
    priceAmount: '8000',
    currency: 'KES',
    county: 'Kisumu',
    locality: 'Milimani',
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-serviced-apt-upperhill',
    slug: 'serviced-apt-upperhill',
    title: 'Serviced Apartment, Upper Hill',
    imageUrl: '/images/properties/serviced-apartment.jpg',
    category: 'SHORT_STAY',
    priceAmount: '7500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Upper Hill',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
];

export default function ShortStayPage() {
  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: 'SHORT_STAY',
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
            src="/images/properties/short-stay.jpg"
            alt="Furnished short-stay apartment"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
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
