import React from 'react';
import type { Metadata } from 'next';
import {
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  MapPin,
} from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { Badge } from '../../../components/ui/Badge';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import { PropertyGallery } from '../../../components/property/PropertyGallery';
import type { PropertyCardProps } from '../../../components/property/PropertyCard';
import PropertyMapLoader from '../../../components/map/PropertyMapLoader';
import { ContactPanel } from '../../../components/property/ContactPanel';
import { ReportPropertyButton } from '../../../components/property/ReportPropertyButton';
import { apiClient } from '../../../lib/api';
import { getCanonicalListings, getListingBySlug } from '../../../lib/listings';



const categoryLabels: Record<PropertyCardProps['category'], string> = {
  RENTAL: 'Rental',
  SALE: 'For Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

export function generateStaticParams() {
  return getCanonicalListings().map((l) => ({ slug: l.slug }));
}

function formatPrice(amount: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return num.toLocaleString('en-KE', { maximumFractionDigits: 0 });
}

function priceSuffix(category: PropertyCardProps['category']): string {
  if (category === 'RENTAL') return ' / month';
  if (category === 'SHORT_STAY') return ' / night';
  return '';
}

type ListingData = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: PropertyCardProps['category'];
  priceAmount: string;
  currency: string;
  county: string;
  locality: string;
  bedrooms?: number;
  bathrooms?: number;
  area?: string;
  latitude?: number;
  longitude?: number;
  verificationRecordId?: string;
  imageUrl?: string;
  images?: { urlOrPath: string }[];
};

/** Maps a local catalogue entry onto the shape the API returns, so the page renders either source unchanged. */
function listingFromCatalogue(slug: string): ListingData | null {
  const listing = getListingBySlug(slug);
  if (!listing) return null;
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    priceAmount: listing.priceAmount,
    currency: listing.currency,
    county: listing.county,
    locality: listing.locality,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    area: listing.area,
    latitude: listing.lat ?? undefined,
    longitude: listing.lng ?? undefined,
    imageUrl: listing.imageUrl,
    images: listing.images.map((urlOrPath) => ({ urlOrPath })),
  };
}

async function fetchListing(slug: string): Promise<ListingData | null> {
  try {
    const res = await apiClient(`/listings/slug/${slug}`);
    if (res.ok) return res.json();
  } catch {
    // API unavailable (e.g. static-export build) — fall back to the local catalogue below.
  }
  return listingFromCatalogue(slug);
}

async function fetchSimilar(category: string, currentSlug: string): Promise<PropertyCardProps[]> {
  try {
    const res = await apiClient(`/listings?category=${category}&pageSize=3&status=PUBLISHED`);
    if (res.ok) {
      const data = await res.json() as { items?: PropertyCardProps[] };
      return (data.items ?? []).filter((l) => l.slug !== currentSlug);
    }
  } catch {
    // API unavailable (e.g. static-export build) — fall back to the local catalogue below.
  }
  return getCanonicalListings()
    .filter((l) => l.category === category && l.slug !== currentSlug)
    .slice(0, 3);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await fetchListing(slug);
  if (!listing) {
    return {
      title: 'Property Not Found | KejaLens',
    };
  }
  return {
    title: `${listing.title} | KejaLens`,
    description: listing.description?.slice(0, 160),
    openGraph: {
      title: listing.title,
      description: listing.description?.slice(0, 160),
    },
  };
}

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = await fetchListing(slug);

  if (!listing) {
    return (
      <>
        <Navbar />
        <main className="bg-background min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="font-serif text-2xl text-ink mb-2">Property Not Found</h1>
            <p className="text-ink-secondary text-sm mb-6">
              This property may have been removed or is no longer available.
            </p>
            <a href="/explore" className="text-emerald-700 underline text-sm">
              Browse all properties
            </a>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const priceSuffixText = priceSuffix(listing.category);
  const mainImage = listing.images?.[0]?.urlOrPath ?? listing.imageUrl ?? '/images/properties/modern-house.jpg';
  const similarProperties = await fetchSimilar(listing.category, slug);

  // JSON-LD structured data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: listing.title,
    description: listing.description,
    offers: {
      '@type': 'Offer',
      price: listing.priceAmount,
      priceCurrency: listing.currency,
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: listing.locality,
      addressRegion: listing.county,
      addressCountry: 'KE',
    },
  };

  return (
    <>
      <Navbar />
      <main className="bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Gallery — clicking any image opens the full-screen lightbox viewer */}
          <PropertyGallery
            images={listing.images?.length ? listing.images.map((img) => img.urlOrPath) : [listing.imageUrl].filter(Boolean) as string[]}
            title={listing.title}
          />

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left — main info */}
            <div className="lg:col-span-2 flex flex-col gap-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="accent">{categoryLabels[listing.category]}</Badge>
                  {listing.verificationRecordId && (
                    <Badge variant="success">Verified</Badge>
                  )}
                </div>
                <h1 className="font-serif text-3xl text-ink">{listing.title}</h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink-secondary text-sm">
                  <MapPin size={14} className="shrink-0" />
                  {listing.locality}, {listing.county} County
                </p>
                <p className="mt-3 text-2xl font-semibold text-primary">
                  {listing.currency} {formatPrice(listing.priceAmount)}
                  {priceSuffixText}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: BedDouble, label: `${listing.bedrooms ?? '—'} Bedrooms` },
                  { icon: Bath, label: `${listing.bathrooms ?? '—'} Bathrooms` },
                  { icon: Maximize2, label: listing.area ?? '—' },
                  { icon: Calendar, label: '—' },
                ].map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-2 bg-surface rounded-xl p-4 text-center"
                  >
                    <Icon size={20} className="text-primary" />
                    <span className="text-sm font-medium text-ink">{label}</span>
                  </div>
                ))}
              </div>

              <div>
                <h2 className="font-serif text-xl text-ink mb-3">About this property</h2>
                <p className="text-ink-secondary text-sm leading-relaxed">{listing.description}</p>
              </div>

              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Location</h2>
                <PropertyMapLoader
                  latitude={listing.latitude ?? null}
                  longitude={listing.longitude ?? null}
                  countyName={listing.county}
                  title={listing.title}
                />
              </div>

              <ReportPropertyButton listingId={listing.id} />
            </div>

            {/* Right — contact */}
            <div className="flex flex-col gap-6">
              <ContactPanel listingId={listing.id} />
            </div>
          </div>

          {similarProperties.length > 0 && (
            <section className="mt-16">
              <h2 className="font-serif text-2xl text-ink mb-6">Similar Properties</h2>
              <PropertyGrid properties={similarProperties} columns={3} />
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
