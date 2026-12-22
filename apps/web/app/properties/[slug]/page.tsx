import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import {
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import type { PropertyCardProps } from '../../../components/property/PropertyCard';
import PropertyMapLoader from '../../../components/map/PropertyMapLoader';
import { getListingBySlug, getAllSlugs, catalogue } from '../../../lib/listings';

export const dynamic = 'force-static';

const categoryLabels: Record<PropertyCardProps['category'], string> = {
  RENTAL: 'Rental',
  SALE: 'For Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

export async function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export const metadata: Metadata = {
  title: 'Property Detail | KejaLens',
  description: 'View property details, images, amenities and contact the agent on KejaLens.',
};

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

/** Fallback listing used when a slug is not found (should not happen in production). */
const fallbackListing = catalogue[1];

const similarProperties: PropertyCardProps[] = [
  {
    id: 'sim-1',
    slug: '3bed-westlands-nairobi',
    title: '3-Bedroom Apartment in Westlands',
    imageUrl: '/images/properties/modern-house.jpg',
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
    id: 'sim-2',
    slug: 'studio-kilimani-nairobi',
    title: '1-Bedroom Studio, Kilimani',
    imageUrl: '/images/properties/studio.jpg',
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
    id: 'sim-3',
    slug: '2bed-nyali-mombasa',
    title: '2-Bedroom Apartment, Nyali',
    imageUrl: '/images/properties/apartment-interior.jpg',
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
];

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = getListingBySlug(slug) ?? fallbackListing;
  const priceSuffixText = priceSuffix(listing.category);

  return (
    <>
      <Navbar />
      <main className="bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Gallery */}
          <div className="grid grid-cols-3 grid-rows-2 gap-3 h-[420px] rounded-2xl overflow-hidden">
            {/* Large main image */}
            <div className="col-span-2 row-span-2 relative">
              <Image
                src={listing.imageUrl}
                alt={`${listing.title} — main photo`}
                fill
                priority
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 66vw"
              />
            </div>
            {/* Top-right */}
            <div className="relative">
              <Image
                src={listing.images?.[1] ?? listing.imageUrl}
                alt={`${listing.title} — photo 2`}
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
            {/* Bottom-right */}
            <div className="relative">
              <Image
                src={listing.images?.[2] ?? listing.imageUrl}
                alt={`${listing.title} — photo 3`}
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Left — main info */}
            <div className="lg:col-span-2 flex flex-col gap-8">
              {/* Title & badges */}
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-3">
                  <Badge variant="accent">{categoryLabels[listing.category]}</Badge>
                  <Badge variant="success">Verified</Badge>
                </div>
                <h1 className="font-serif text-3xl text-ink">
                  {listing.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink-secondary text-sm">
                  <MapPin size={14} className="shrink-0" />
                  {listing.locality}, {listing.county} County
                </p>
                <p className="mt-3 text-2xl font-semibold text-primary">
                  {listing.currency} {formatPrice(listing.priceAmount)}
                  {priceSuffixText}
                </p>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: BedDouble, label: `${listing.bedrooms ?? 4} Bedrooms` },
                  { icon: Bath, label: `${listing.bathrooms ?? 3} Bathrooms` },
                  { icon: Maximize2, label: listing.area ?? '—' },
                  { icon: Calendar, label: listing.yearBuilt ? `Built ${listing.yearBuilt}` : '—' },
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

              {/* Description */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-3">About this property</h2>
                <p className="text-ink-secondary text-sm leading-relaxed">
                  {listing.description}
                </p>
                {listing.isDemo && (
                  <p className="mt-3 text-xs text-muted italic">
                    This is demonstration content. Property details are illustrative only.
                  </p>
                )}
              </div>

              {/* Map */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Location</h2>
                <PropertyMapLoader
                  latitude={listing.lat ?? null}
                  longitude={listing.lng ?? null}
                  countyName={listing.county}
                  title={listing.title}
                />
              </div>
            </div>

            {/* Right — enquiry + agent */}
            <div className="flex flex-col gap-6">
              {/* Enquiry form */}
              <div className="bg-white rounded-2xl border border-surface p-6 shadow-sm">
                <h2 className="font-serif text-lg text-ink mb-5">Enquire About This Property</h2>
                <form className="flex flex-col gap-4">
                  <Input id="enq-name" label="Your Name" placeholder="Jane Mwangi" required />
                  <Input id="enq-email" label="Email" type="email" placeholder="jane@example.com" required />
                  <Input id="enq-phone" label="Phone" type="tel" placeholder="+254 700 000 000" />
                  <div className="flex flex-col gap-1">
                    <label htmlFor="enq-message" className="text-sm font-medium text-ink">
                      Message
                    </label>
                    <textarea
                      id="enq-message"
                      rows={4}
                      placeholder={`I am interested in ${listing.title}...`}
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                    />
                  </div>
                  <Button variant="primary" size="md" type="submit">
                    Send Enquiry
                  </Button>
                  <a
                    href={`https://wa.me/254748255466?text=I%20am%20interested%20in%20${encodeURIComponent(listing.title)}%20on%20KejaLens`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg font-medium px-5 py-2.5 text-base bg-[#25D366] text-white hover:bg-[#1ebe59] transition-colors"
                  >
                    <MessageCircle size={18} />
                    Chat on WhatsApp
                  </a>
                </form>
              </div>

              {/* Agent card */}
              <div className="bg-white rounded-2xl border border-surface p-5 shadow-sm">
                <h2 className="font-serif text-lg text-ink mb-4">Listed by</h2>
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-surface flex items-center justify-center shrink-0">
                    <span className="text-xl font-serif text-ink-secondary">KL</span>
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm">KejaLens Team</p>
                    <p className="text-xs text-ink-secondary">Ellines Tech</p>
                    <a
                      href="tel:+254728807213"
                      className="text-xs text-ink-secondary hover:text-primary transition-colors mt-0.5 block"
                    >
                      +254 728 807 213
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Similar properties */}
          <section className="mt-16">
            <h2 className="font-serif text-2xl text-ink mb-6">Similar Properties</h2>
            <PropertyGrid properties={similarProperties} columns={3} />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
