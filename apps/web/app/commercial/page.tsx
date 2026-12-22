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
    id: 'prop-commercial-cbd',
    slug: 'commercial-cbd-nairobi',
    title: 'Prime Commercial Space, CBD Nairobi',
    imageUrl: '/images/properties/commercial.jpg',
    category: 'COMMERCIAL',
    priceAmount: '250000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'CBD',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-warehouse-mlolongo',
    slug: 'warehouse-mlolongo-machakos',
    title: 'Industrial Warehouse, Mlolongo',
    imageUrl: '/images/properties/warehouse.jpg',
    category: 'COMMERCIAL',
    priceAmount: '350000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Mlolongo',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-office-westlands',
    slug: 'office-westlands-nairobi',
    title: 'Modern Office Suite, Westlands',
    imageUrl: '/images/about/office.jpg',
    category: 'COMMERCIAL',
    priceAmount: '120000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-retail-kisumu',
    slug: 'retail-kisumu',
    title: 'Retail Unit, Kisumu CBD',
    imageUrl: '/images/properties/retail.jpg',
    category: 'COMMERCIAL',
    priceAmount: '80000',
    currency: 'KES',
    county: 'Kisumu',
    locality: 'CBD',
    status: 'PUBLISHED',
  },
];

export default function CommercialPage() {
  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: 'COMMERCIAL',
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
            src="/images/properties/commercial.jpg"
            alt="Commercial buildings in Nairobi"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-black/55" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-white mb-3">Commercial Properties</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Office spaces, retail units, warehouses and industrial properties for rent and sale across Kenya.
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
