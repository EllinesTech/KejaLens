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
    id: 'prop-3bed-lavington',
    slug: '3bed-lavington-nairobi',
    title: '3-Bedroom Townhouse, Lavington',
    imageUrl: '/images/properties/townhouse.jpg',
    category: 'SALE',
    priceAmount: '14500000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Lavington',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-5bed-runda',
    slug: '5bed-runda-nairobi',
    title: '5-Bedroom Villa, Runda',
    imageUrl: '/images/properties/villa.jpg',
    category: 'SALE',
    priceAmount: '45000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    bedrooms: 5,
    bathrooms: 4,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-4bed-nyali-sale',
    slug: '4bed-nyali-mombasa',
    title: '4-Bedroom Maisonette, Nyali',
    imageUrl: '/images/properties/development.jpg',
    category: 'SALE',
    priceAmount: '22000000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-2bed-thika-road',
    slug: '2bed-thika-road-nairobi',
    title: '2-Bedroom Apartment, Thika Road',
    imageUrl: '/images/properties/apartment-interior.jpg',
    category: 'SALE',
    priceAmount: '7500000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kasarani',
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
];

export default function BuyPage() {
  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: 'SALE',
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
            src="/images/properties/house-exterior.jpg"
            alt="Family house for sale in Kenya"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-white mb-3">Properties for Sale</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Find your dream home — houses, apartments, townhouses and villas for sale across Kenya.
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
