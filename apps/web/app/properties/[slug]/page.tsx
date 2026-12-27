import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  MapPin,
  User,
} from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { Badge } from '../../../components/ui/Badge';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import { PropertyGallery } from '../../../components/property/PropertyGallery';
import type { PropertyCardProps } from '../../../components/property/PropertyCard';
import PropertyMapLoader from '../../../components/map/PropertyMapLoader';
import { ContactPanel } from '../../../components/property/ContactPanel';
import { SaveButton } from '../../../components/property/SaveButton';
import { ShareButton } from '../../../components/property/ShareButton';
import { ReportListingButton } from '../../../components/property/ReportListingButton';
import { VideoPlayer } from '../../../components/property/VideoPlayer';
import { EnquiryForm } from '../../../components/listings/EnquiryForm';
import { VerificationBadge } from '../../../components/listings/VerificationBadge';
import { apiClient } from '../../../lib/api';
import {
  getCanonicalListings,
  getListingBySlug,
  FALLBACK_COVER_IMAGE,
} from '../../../lib/listings';
import { SITE_URL } from '../../../lib/site';

export const revalidate = 300;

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

type ListingMedia = {
  id: string;
  url: string;
  mimeType: string;
};

type ListingData = {
  id: string;
  slug: string;
  title: string;
  description: string;
  status: string;
  category: PropertyCardProps['category'];
  priceAmount: string;
  currency: string;
  county: string;
  locality: string;
  subArea?: string | null;
  bedrooms?: number;
  bathrooms?: number;
  floorArea?: string | null;
  landSize?: string | null;
  furnished?: string | null;
  condition?: string | null;
  amenities?: string[];
  availableFrom?: string | null;
  leaseDuration?: string | null;
  guestCapacity?: number | null;
  isNewDevelopment?: boolean;
  isOffPlan?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  isVerified?: boolean;
  verificationRecordId?: string | null;
  verifiedAt?: string | null;
  documentType?: string | null;
  advertiserName?: string | null;
  advertiserType?: string | null;
  imageUrl?: string;
  images?: { urlOrPath: string }[];
  media?: ListingMedia[];
  /** Legacy field — some catalogue entries store area here */
  area?: string;
};

function listingFromCatalogue(slug: string): ListingData | null {
  const listing = getListingBySlug(slug);
  if (!listing) return null;
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    status: listing.status,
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
    amenities: listing.amenities ?? [],
    isVerified: false,
  };
}

async function fetchListing(slug: string): Promise<ListingData | null> {
  try {
    const res = await apiClient(`/listings/slug/${slug}`);
    if (res.status === 404) return null;
    if (res.ok) return res.json();
  } catch {
    // API unavailable — fall back to the local catalogue.
  }
  return listingFromCatalogue(slug);
}

/** Row shape returned by GET /listings (Listing fields plus imageUrl). */
type SimilarListingRow = {
  id: string;
  slug: string;
  title: string;
  category: PropertyCardProps['category'];
  priceAmount: string;
  currency: string;
  county: string;
  locality: string;
  bedrooms?: number | null;
  bathrooms?: number | null;
  imageUrl?: string;
};

function toSimilarCard(row: SimilarListingRow): PropertyCardProps {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    imageUrl: row.imageUrl || FALLBACK_COVER_IMAGE,
    category: row.category,
    priceAmount: row.priceAmount,
    currency: row.currency as PropertyCardProps['currency'],
    county: row.county,
    locality: row.locality,
    bedrooms: row.bedrooms ?? undefined,
    bathrooms: row.bathrooms ?? undefined,
    status: 'PUBLISHED',
  };
}

async function fetchSimilar(
  category: string,
  county: string,
  currentSlug: string,
): Promise<PropertyCardProps[]> {
  try {
    const res = await apiClient(
      `/listings?category=${category}&county=${encodeURIComponent(county)}&pageSize=5&status=PUBLISHED`,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as
      | SimilarListingRow[]
      | { items?: SimilarListingRow[] };
    // The endpoint returns a bare array; tolerate an items wrapper too.
    const rows = Array.isArray(data) ? data : (data.items ?? []);
    return rows
      .map(toSimilarCard)
      .filter((l) => l.slug !== currentSlug)
      .slice(0, 4);
  } catch {
    // Fall back to catalogue.
  }
  return getCanonicalListings()
    .filter((l) => l.category === category && l.county === county && l.slug !== currentSlug)
    .slice(0, 4);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await fetchListing(slug);
  if (!listing) {
    return { title: 'Property Not Found | KejaLens' };
  }
  const firstImage = listing.images?.[0]?.urlOrPath ?? listing.imageUrl;
  const canonicalUrl = `${SITE_URL}/properties/${slug}`;
  const isSoldOrLet = listing.status === 'SOLD' || listing.status === 'LET';
  return {
    title: `${listing.title} | KejaLens`,
    description: listing.description?.slice(0, 160),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(isSoldOrLet ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: listing.title,
      description: listing.description?.slice(0, 160),
      url: canonicalUrl,
      siteName: 'KejaLens',
      type: 'website',
      images: firstImage ? [{ url: firstImage, alt: listing.title }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: listing.title,
      description: listing.description?.slice(0, 160),
      images: firstImage ? [firstImage] : undefined,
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

  // 6.6 — 404 for unknown or non-published listings
  if (!listing || listing.status !== 'PUBLISHED') {
    notFound();
  }

  const priceSuffixText = priceSuffix(listing.category);
  const similarProperties = await fetchSimilar(listing.category, listing.county, slug);

  const galleryImages: string[] = listing.images?.length
    ? listing.images.map((img) => img.urlOrPath)
    : [listing.imageUrl].filter(Boolean) as string[];

  // Up to 10 images as required
  const displayImages = galleryImages.slice(0, 10);

  // Video media item (task 6.5)
  const videoMedia = listing.media?.find((m) => m.mimeType === 'video/mp4') ?? null;

  // Specs — coalesce API field names with catalogue field names
  const floorArea = listing.floorArea ?? listing.area ?? null;
  const amenities = listing.amenities ?? [];

  // JSON-LD structured data — task 15.2 (Residence) + task 15.4 (BreadcrumbList)
  const canonicalUrl = `${SITE_URL}/properties/${slug}`;
  const categoryLabel = categoryLabels[listing.category] ?? listing.category;

  const residenceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name: listing.title,
    description: listing.description,
    url: canonicalUrl,
    image: displayImages,
    offers: {
      '@type': 'Offer',
      price: listing.priceAmount,
      priceCurrency: listing.currency ?? 'KES',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: listing.locality,
      addressRegion: listing.county,
      addressCountry: 'KE',
    },
    ...(listing.bedrooms != null ? { numberOfRooms: listing.bedrooms } : {}),
    ...(floorArea
      ? {
          floorSize: {
            '@type': 'QuantitativeValue',
            value: parseFloat(floorArea) || floorArea,
            unitCode: 'MTK',
          },
        }
      : {}),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: categoryLabel,
        item: `${SITE_URL}/${listing.category === 'SALE' ? 'buy' : listing.category === 'RENTAL' ? 'rent' : listing.category === 'SHORT_STAY' ? 'short-stay' : listing.category === 'DEVELOPMENT' ? 'developments' : listing.category.toLowerCase()}`,
      },
      { '@type': 'ListItem', position: 3, name: listing.title, item: canonicalUrl },
    ],
  };

  return (
    <>
      <Navbar />
      <main className="bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(residenceJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Gallery — up to 10 images, first has priority */}
          <PropertyGallery images={displayImages} title={listing.title} />

          {/* Action row */}
          <div className="mt-4 flex flex-wrap items-center gap-2 justify-end">
            <SaveButton listingId={listing.id} slug={listing.slug} />
            <ShareButton />
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* ── Left column ──────────────────────────────────────────── */}
            <div className="lg:col-span-2 flex flex-col gap-8">

              {/* Title / price / location */}
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="accent">{categoryLabels[listing.category]}</Badge>
                  {/* Verification badge (task 9.6) */}
                  <VerificationBadge
                    isVerified={listing.isVerified ?? false}
                    verifiedAt={listing.verifiedAt ?? undefined}
                    documentType={listing.documentType ?? undefined}
                  />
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

              {/* Full specifications (task 6.1 section 2) */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Specifications</h2>
                <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {listing.bedrooms != null && (
                    <SpecItem icon={<BedDouble size={18} />} label="Bedrooms" value={String(listing.bedrooms)} />
                  )}
                  {listing.bathrooms != null && (
                    <SpecItem icon={<Bath size={18} />} label="Bathrooms" value={String(listing.bathrooms)} />
                  )}
                  {floorArea && (
                    <SpecItem icon={<Maximize2 size={18} />} label="Floor Area" value={floorArea} />
                  )}
                  {listing.landSize && (
                    <SpecItem icon={<Maximize2 size={18} />} label="Land Size" value={listing.landSize} />
                  )}
                  {listing.furnished && (
                    <SpecItem icon={null} label="Furnished" value={listing.furnished} />
                  )}
                  {listing.condition && (
                    <SpecItem icon={null} label="Condition" value={listing.condition} />
                  )}
                  {listing.availableFrom && (
                    <SpecItem icon={<Calendar size={18} />} label="Available From" value={new Date(listing.availableFrom).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })} />
                  )}
                  {listing.leaseDuration && (
                    <SpecItem icon={null} label="Lease Duration" value={listing.leaseDuration} />
                  )}
                  {listing.guestCapacity != null && (
                    <SpecItem icon={<User size={18} />} label="Guest Capacity" value={String(listing.guestCapacity)} />
                  )}
                  {listing.isNewDevelopment && (
                    <SpecItem icon={null} label="New Development" value="Yes" />
                  )}
                  {listing.isOffPlan && (
                    <SpecItem icon={null} label="Off-Plan" value="Yes" />
                  )}
                </dl>
              </div>

              {/* Amenities */}
              {amenities.length > 0 && (
                <div>
                  <h2 className="font-serif text-xl text-ink mb-3">Amenities</h2>
                  <ul className="flex flex-wrap gap-2">
                    {amenities.map((a) => (
                      <li key={a}>
                        <span className="inline-block bg-surface px-3 py-1 rounded-full text-xs text-ink font-medium">
                          {a}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Description */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-3">About this property</h2>
                <p className="text-ink-secondary text-sm leading-relaxed">{listing.description}</p>
              </div>

              {/* Advertiser info (task 6.1 section 5) */}
              {(listing.advertiserName || listing.advertiserType) && (
                <div className="bg-surface rounded-xl p-4 flex items-start gap-3">
                  <div className="p-2 rounded-full bg-white border border-surface">
                    <User size={18} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {listing.advertiserName ?? 'Private Advertiser'}
                    </p>
                    {listing.advertiserType && (
                      <p className="text-xs text-ink-secondary mt-0.5">{listing.advertiserType}</p>
                    )}
                  </div>
                </div>
              )}

              {/* Video player (task 6.5) */}
              {videoMedia && (
                <VideoPlayer url={videoMedia.url} title={listing.title} />
              )}

              {/* Map (task 6.1 section 3) */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Location</h2>
                <PropertyMapLoader
                  latitude={listing.latitude ?? null}
                  longitude={listing.longitude ?? null}
                  countyName={listing.county}
                  title={listing.title}
                />
              </div>

              {/* Report (task 6.4) */}
              <ReportListingButton listingId={listing.id} />
            </div>

            {/* ── Right column — contact ───────────────────────────── */}
            <div className="flex flex-col gap-6">
              <ContactPanel listingId={listing.id} listingTitle={listing.title} />
              <EnquiryForm listingId={listing.id} listingSlug={listing.slug} />
            </div>
          </div>

          {/* Similar properties (task 6.1 section 6) */}
          {similarProperties.length > 0 && (
            <section className="mt-16">
              <h2 className="font-serif text-2xl text-ink mb-6">Similar Properties</h2>
              <PropertyGrid properties={similarProperties} columns={4} />
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

function SpecItem({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1 bg-surface rounded-xl p-3">
      <dt className="flex items-center gap-1.5 text-xs text-ink-secondary">
        {icon && <span className="text-primary">{icon}</span>}
        {label}
      </dt>
      <dd className="text-sm font-medium text-ink">{value}</dd>
    </div>
  );
}
