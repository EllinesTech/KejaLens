'use client';
import React, { Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { FilterPanel, FilterValues } from '../../components/search/FilterPanel';
import { COUNTY_NAMES } from '../../lib/counties';
import { PropertyGrid } from '../../components/property/PropertyGrid';
import { Button } from '../../components/ui/Button';
import { filterListings } from '../../lib/filter';
import { getCanonicalListings } from '../../lib/listings';
import { SITE_URL } from '../../lib/site';
import { SlidersHorizontal, X } from 'lucide-react';

function ExploreContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const locationParam = searchParams.get('location') || '';
  const locationCounty = COUNTY_NAMES.includes(locationParam) ? locationParam : '';

  const filters: FilterValues = {
    selectedCategory: (searchParams.get('category') as FilterValues['selectedCategory']) || '',
    selectedCounty: searchParams.get('county') || locationCounty,
    selectedSubArea:
      searchParams.get('subArea') || (!locationCounty && locationParam ? locationParam : ''),
    selectedPropertyType: searchParams.get('type') || '',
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
    if (next.selectedPropertyType) params.set('type', next.selectedPropertyType);
    if (next.minPrice) params.set('minPrice', next.minPrice);
    if (next.maxPrice) params.set('maxPrice', next.maxPrice);
    if (next.minBedrooms) params.set('minBedrooms', next.minBedrooms);
    const qs = params.toString();
    router.replace(pathname + (qs ? '?' + qs : ''));
  }

  const visibleProperties = filterListings(getCanonicalListings(), filters);

  return (
    <>
      <Navbar />
      <main>
        {/* Breadcrumb JSON-LD */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
                { '@type': 'ListItem', position: 2, name: 'Explore Properties', item: `${SITE_URL}/explore` },
              ],
            }),
          }}
        />

        {/* Hero */}
        <section className="relative py-24 overflow-hidden">
          <Image
            src="/images/hero/nairobi-skyline.jpg"
            alt="Nairobi skyline with the KICC tower rising over the city"
            fill
            priority
            className="object-cover"
            sizes="100vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">All categories, all counties</span>
            <h1 className="font-serif text-4xl text-white mb-3">Explore Properties</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Browse thousands of verified listings across Kenya — rentals, sales, land and
              commercial spaces.
            </p>
          </div>
        </section>

        {/* Content */}
        <section className="bg-background py-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {/* Mobile filter toggle */}
            <div className="flex items-center justify-between mb-6 lg:hidden">
              <p className="text-sm text-ink-secondary">{visibleProperties.length} properties</p>
              <Button variant="secondary" size="sm" onClick={() => setSidebarOpen((v) => !v)}>
                {sidebarOpen ? <X size={16} /> : <SlidersHorizontal size={16} />}
                {sidebarOpen ? 'Close' : 'Filters'}
              </Button>
            </div>
            <div className="flex gap-8">
              {/* Sidebar */}
              <aside
                className={['w-72 shrink-0', sidebarOpen ? 'block' : 'hidden', 'lg:block'].join(
                  ' ',
                )}
              >
                <FilterPanel {...filters} onChange={handleFilterChange} />
              </aside>
              {/* Grid */}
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
        </section>
      </main>
      <Footer />
    </>
  );
}

export default function ExploreClient() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-ink-secondary text-sm">Loading…</p>
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
