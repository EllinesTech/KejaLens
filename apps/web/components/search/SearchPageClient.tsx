'use client';

import React, { useState } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { FilterPanel, FilterValues } from './FilterPanel';
import { PropertyGrid } from '../property/PropertyGrid';
import { Button } from '../ui/Button';
import { filterListings } from '../../lib/filter';
import { getCanonicalListings } from '../../lib/listings';
import { SlidersHorizontal, X } from 'lucide-react';

export interface SearchPageClientProps {
  initialFilters: {
    q?: string;
    category?: string;
    county?: string;
    subArea?: string;
    type?: string;
    minPrice?: string;
    maxPrice?: string;
    bedrooms?: string;
    bathrooms?: string;
    furnished?: string;
    condition?: string;
    amenities?: string[];
    isVerified?: string;
    isNewDevelopment?: string;
    advertiserType?: string;
    sort?: string;
    page?: string;
  };
}

export function SearchPageClient({ initialFilters }: SearchPageClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filters: FilterValues = {
    selectedCategory:
      (searchParams.get('category') as FilterValues['selectedCategory']) ||
      (initialFilters.category as FilterValues['selectedCategory']) ||
      '',
    selectedCounty: searchParams.get('county') || initialFilters.county || '',
    selectedSubArea: searchParams.get('subArea') || initialFilters.subArea || '',
    selectedPropertyType: searchParams.get('type') || initialFilters.type || '',
    minPrice: searchParams.get('minPrice') || initialFilters.minPrice || '',
    maxPrice: searchParams.get('maxPrice') || initialFilters.maxPrice || '',
    minBedrooms: searchParams.get('bedrooms') || initialFilters.bedrooms || '',
  };

  function handleFilterChange(updated: Partial<FilterValues>) {
    const next = { ...filters, ...updated };
    const params = new URLSearchParams();
    if (next.selectedCategory) params.set('category', next.selectedCategory);
    if (next.selectedCounty) params.set('county', next.selectedCounty);
    if (next.selectedSubArea) params.set('subArea', next.selectedSubArea);
    if (next.selectedPropertyType) params.set('type', next.selectedPropertyType);
    if (next.minPrice) params.set('minPrice', next.minPrice);
    if (next.maxPrice) params.set('maxPrice', next.maxPrice);
    if (next.minBedrooms) params.set('bedrooms', next.minBedrooms);
    const qs = params.toString();
    router.replace(pathname + (qs ? '?' + qs : ''));
  }

  const visibleProperties = filterListings(getCanonicalListings(), filters);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center justify-between mb-6 lg:hidden">
        <p className="text-sm text-ink-secondary">{visibleProperties.length} properties</p>
        <Button variant="secondary" size="sm" onClick={() => setSidebarOpen((v) => !v)}>
          {sidebarOpen ? <X size={16} /> : <SlidersHorizontal size={16} />}
          {sidebarOpen ? 'Close' : 'Filters'}
        </Button>
      </div>

      <div className="flex gap-8">
        <aside
          className={['w-72 shrink-0', sidebarOpen ? 'block' : 'hidden', 'lg:block'].join(' ')}
        >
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
                {visibleProperties.length}{' '}
                {visibleProperties.length === 1 ? 'property' : 'properties'}
              </p>
              <PropertyGrid properties={visibleProperties} columns={3} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
