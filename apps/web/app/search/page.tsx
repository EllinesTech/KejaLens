import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { SearchPageClient } from '../../components/search/SearchPageClient';

export const metadata: Metadata = {
  title: 'Search Properties — KejaLens',
  description:
    'Search for houses, apartments, land and commercial properties across all 47 counties in Kenya.',
  alternates: {
    canonical: 'https://kejalens.ellines.co.ke/search',
  },
  openGraph: {
    title: 'Search Properties — KejaLens',
    description:
      'Search for houses, apartments, land and commercial properties across all 47 counties in Kenya.',
    url: 'https://kejalens.ellines.co.ke/search',
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Search Properties — KejaLens',
    description:
      'Search for houses, apartments, land and commercial properties across all 47 counties in Kenya.',
  },
};

// Search params are read client-side via useSearchParams inside SearchPageClient.
// Passing empty defaults here keeps this page statically exportable.
const defaultFilters = {
  q: '',
  category: '',
  county: '',
  subArea: '',
  type: '',
  minPrice: '',
  maxPrice: '',
  bedrooms: '',
  bathrooms: '',
  furnished: '',
  condition: '',
  amenities: [] as string[],
  isVerified: '',
  isNewDevelopment: '',
  advertiserType: '',
  sort: 'recent',
  page: '1',
};

export default function SearchPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background">
        <Suspense>
          <SearchPageClient initialFilters={defaultFilters} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
