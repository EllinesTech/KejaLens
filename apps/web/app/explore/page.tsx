'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { FilterPanel, FilterValues } from '../../components/search/FilterPanel';
import { PropertyGrid } from '../../components/property/PropertyGrid';
import { SearchBar } from '../../components/property/SearchBar';
import { Button } from '../../components/ui/Button';
import type { PropertyCardProps } from '../../components/property/PropertyCard';
import { SlidersHorizontal, X } from 'lucide-react';

const allDemoProperties: PropertyCardProps[] = [
  {
    id: 'exp-1',
    slug: 'demo-3bed-westlands-nairobi',
    title: '3-Bedroom Apartment in Westlands',
    imageUrl: 'https://images.unsplash.com/photo-1600596542815-0c92b4ced5e9?w=800&q=80',
    category: 'RENTAL',
    priceAmount: '85000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-2',
    slug: 'demo-4bed-karen-nairobi',
    title: '4-Bedroom Family House in Karen',
    imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003dc604f?w=800&q=80',
    category: 'RENTAL',
    priceAmount: '180000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-3',
    slug: 'demo-5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800&q=80',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-4',
    slug: 'demo-commercial-cbd-nairobi',
    title: 'Prime Commercial Space, CBD Nairobi',
    imageUrl: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=800&q=80',
    category: 'COMMERCIAL',
    priceAmount: '250000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'CBD',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-5',
    slug: 'demo-studio-kilimani-nairobi',
    title: '1-Bedroom Studio, Kilimani',
    imageUrl: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80',
    category: 'RENTAL',
    priceAmount: '35000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-6',
    slug: 'demo-3bed-lavington-nairobi',
    title: '3-Bedroom Townhouse, Lavington',
    imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80',
    category: 'SALE',
    priceAmount: '14500000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Lavington',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-7',
    slug: 'demo-beachfront-diani-kwale',
    title: 'Beachfront Cottage, Diani',
    imageUrl: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?w=800&q=80',
    category: 'SHORT_STAY',
    priceAmount: '12000',
    currency: 'KES',
    county: 'Kwale',
    locality: 'Diani',
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-8',
    slug: 'demo-warehouse-mlolongo-machakos',
    title: 'Industrial Warehouse, Mlolongo',
    imageUrl: 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?w=800&q=80',
    category: 'COMMERCIAL',
    priceAmount: '350000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Mlolongo',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-9',
    slug: 'demo-ridgeview-runda-nairobi',
    title: 'The Ridgeview Residences, Runda',
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80',
    category: 'DEVELOPMENT',
    priceAmount: '18000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    bedrooms: 3,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-10',
    slug: 'demo-10acre-kajiado',
    title: '10-Acre Farm Land, Kajiado',
    imageUrl: 'https://images.unsplash.com/photo-1529419412599-7bb870e11810?w=800&q=80',
    category: 'LAND',
    priceAmount: '18500000',
    currency: 'KES',
    county: 'Kajiado',
    locality: 'Kitengela',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-11',
    slug: 'demo-2bed-nyali-mombasa',
    title: '2-Bedroom Apartment, Nyali',
    imageUrl: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80',
    category: 'RENTAL',
    priceAmount: '55000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'exp-12',
    slug: 'demo-5bed-runda-nairobi',
    title: '5-Bedroom Villa, Runda',
    imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80',
    category: 'SALE',
    priceAmount: '45000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    bedrooms: 5,
    bathrooms: 4,
    status: 'PUBLISHED',
    isDemo: true,
  },
];

function matchesQuery(property: PropertyCardProps, q: string): boolean {
  if (!q) return true;
  const lower = q.toLowerCase();
  return (
    property.title.toLowerCase().includes(lower) ||
    property.county.toLowerCase().includes(lower) ||
    property.locality.toLowerCase().includes(lower) ||
    property.category.toLowerCase().includes(lower)
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={null}>
      <ExplorePageContent />
    </Suspense>
  );
}

function ExplorePageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialLocation = searchParams.get('location') ?? '';

  const [filters, setFilters] = useState<FilterValues>({
    selectedCategory: '',
    selectedCounty: '',
    minPrice: '',
    maxPrice: '',
    minBedrooms: '',
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const searchLabel = [initialQuery, initialLocation].filter(Boolean).join(' · ');

  // Apply client-side filters and search query to the demo dataset
  const filtered = allDemoProperties.filter((p) => {
    if (filters.selectedCategory && p.category !== filters.selectedCategory) return false;
    if (filters.selectedCounty && p.county !== filters.selectedCounty) return false;
    if (filters.minPrice && parseFloat(p.priceAmount) < parseFloat(filters.minPrice)) return false;
    if (filters.maxPrice && parseFloat(p.priceAmount) > parseFloat(filters.maxPrice)) return false;
    if (filters.minBedrooms && filters.minBedrooms !== '5+') {
      const min = parseInt(filters.minBedrooms, 10);
      if ((p.bedrooms ?? 0) < min) return false;
    }
    if (filters.minBedrooms === '5+' && (p.bedrooms ?? 0) < 5) return false;
    if (!matchesQuery(p, initialQuery)) return false;
    if (
      initialLocation &&
      !(
        p.locality.toLowerCase().includes(initialLocation.toLowerCase()) ||
        p.county.toLowerCase().includes(initialLocation.toLowerCase())
      )
    ) {
      return false;
    }
    return true;
  });

  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-surface py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h1 className="font-serif text-4xl text-ink mb-2">Explore Properties</h1>
              <p className="text-ink-secondary text-base max-w-xl mx-auto">
                Browse verified listings across Kenya — rentals, sales, land and commercial spaces.
              </p>
            </div>
            <div className="max-w-2xl mx-auto">
              <SearchBar defaultValue={initialQuery} />
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="bg-background py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Mobile filter toggle */}
            <div className="flex items-center justify-between mb-6 lg:hidden">
              <p className="text-sm text-ink-secondary">
                {filtered.length} {filtered.length === 1 ? 'property' : 'properties'}
                {initialQuery && (
                  <span className="ml-1 text-primary">for "{initialQuery}"</span>
                )}
                {initialLocation && !initialQuery && (
                  <span className="ml-1 text-primary">in "{initialLocation}"</span>
                )}
              </p>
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
              {/* Sidebar */}
              <aside className={['w-72 shrink-0', sidebarOpen ? 'block' : 'hidden', 'lg:block'].join(' ')}>
                <FilterPanel {...filters} onChange={(u) => setFilters((f) => ({ ...f, ...u }))} />
              </aside>

              {/* Grid */}
              <div className="flex-1 min-w-0">
                {/* Desktop result count */}
                <div className="hidden lg:flex items-center justify-between mb-6">
                  <p className="text-sm text-ink-secondary">
                    {filtered.length} {filtered.length === 1 ? 'property' : 'properties'}
                    {(initialQuery || initialLocation) && (
                      <span className="ml-1 text-primary">matching "{searchLabel}"</span>
                    )}
                  </p>
                </div>
                {filtered.length > 0 ? (
                  <PropertyGrid properties={filtered} columns={3} />
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
                    <p className="text-lg font-semibold text-ink">No properties found</p>
                    <p className="text-sm text-ink-secondary max-w-sm">
                      Try adjusting your filters or search term. More listings are added daily.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilters({
                        selectedCategory: '',
                        selectedCounty: '',
                        minPrice: '',
                        maxPrice: '',
                        minBedrooms: '',
                      })}
                      className="mt-2 text-sm text-primary hover:underline"
                    >
                      Clear all filters
                    </button>
                  </div>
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
