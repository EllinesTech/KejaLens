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
    id: 'prop-ridgeview-runda',
    slug: 'ridgeview-runda-nairobi',
    title: 'The Ridgeview Residences, Runda',
    imageUrl: '/images/properties/villa.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '18000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    bedrooms: 3,
    bathrooms: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-azure-ocean-nyali',
    slug: 'azure-ocean-nyali',
    title: 'Azure Ocean Suites, Nyali',
    imageUrl: '/images/properties/development.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '8000000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-greenpark-athi-river',
    slug: 'greenpark-athi-river',
    title: 'Green Park Estate, Athi River',
    imageUrl: '/images/properties/townhouse.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '6500000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Athi River',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
];

export default function DevelopmentsPage() {
  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: 'DEVELOPMENT',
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
            src="/images/properties/development.jpg"
            alt="New property development in Kenya"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-white mb-3">New Developments</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Off-plan and newly completed residential developments from Kenya&apos;s leading developers.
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
