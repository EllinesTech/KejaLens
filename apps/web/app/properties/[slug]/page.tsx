import React from 'react';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import {
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  MapPin,
  MessageCircle,
  Wifi,
  Car,
  Shield,
  Zap,
  Droplets,
  Trees,
  UtensilsCrossed,
  Dumbbell,
  WavesLadder,
  Building2,
  Layers,
} from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import { getListingBySlug, getAllSlugs, catalogue } from '../../../lib/listings';

export const dynamic = 'force-static';

export async function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = getListingBySlug(slug);
  if (!listing) {
    return { title: 'Property Not Found | KejaLens' };
  }
  return {
    title: `${listing.title} | KejaLens`,
    description: listing.description.slice(0, 155),
  };
}

const amenityIconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  'Fibre Internet': Wifi,
  'Wi-Fi': Wifi,
  'Parking': Car,
  '24/7 Security': Shield,
  '24/7 Concierge': Shield,
  'Backup Power': Zap,
  'Backup Generator': Zap,
  'Borehole Water': Droplets,
  'Landscaped Gardens': Trees,
  "Chef's Kitchen": UtensilsCrossed,
  'Fully Equipped Kitchen': UtensilsCrossed,
  'Fully Equipped Kitchenette': UtensilsCrossed,
  'Gym Access': Dumbbell,
  'Gym': Dumbbell,
  'Gym Room': Dumbbell,
  'Swimming Pool': WavesLadder,
  'Infinity Pool': WavesLadder,
  'Clubhouse': Building2,
  'Rooftop Terrace': Layers,
  'Rooftop Access': Layers,
};

function AmenityIcon({ name }: { name: string }) {
  const Icon = amenityIconMap[name] ?? Shield;
  return <Icon size={16} className="text-primary shrink-0" />;
}

function formatPrice(amount: string): string {
  const num = parseFloat(amount);
  if (isNaN(num)) return amount;
  return num.toLocaleString('en-KE', { maximumFractionDigits: 0 });
}

const categoryLabels: Record<string, string> = {
  RENTAL: 'Rental',
  SALE: 'For Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listing = getListingBySlug(slug);

  if (!listing) {
    notFound();
  }

  // Pick up to 3 similar listings (same category, different slug, canonical only)
  const similar = catalogue
    .filter((l) => l.slug !== slug && l.category === listing.category && !l.slug.startsWith('demo-'))
    .slice(0, 3)
    .map((l) => ({ ...l }));

  const [mainImage, secondImage, thirdImage] = listing.images;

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
                src={mainImage}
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
                src={secondImage ?? mainImage}
                alt={`${listing.title} — photo 2`}
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
            {/* Bottom-right */}
            <div className="relative">
              <Image
                src={thirdImage ?? mainImage}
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
                  <Badge variant="accent">{categoryLabels[listing.category] ?? listing.category}</Badge>
                  <Badge variant="success">Verified</Badge>
                </div>
                <h1 className="font-serif text-3xl text-ink">{listing.title}</h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink-secondary text-sm">
                  <MapPin size={14} className="shrink-0" />
                  {listing.locality}, {listing.county} County
                </p>
                <p className="mt-3 text-2xl font-semibold text-primary">
                  {listing.currency} {formatPrice(listing.priceAmount)}
                  {listing.priceSuffix && (
                    <span className="text-base font-normal text-ink-secondary"> {listing.priceSuffix}</span>
                  )}
                </p>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {listing.bedrooms !== undefined && (
                  <div className="flex flex-col items-center gap-2 bg-surface rounded-xl p-4 text-center">
                    <BedDouble size={20} className="text-primary" />
                    <span className="text-sm font-medium text-ink">
                      {listing.bedrooms} {listing.bedrooms === 1 ? 'Bedroom' : 'Bedrooms'}
                    </span>
                  </div>
                )}
                {listing.bathrooms !== undefined && (
                  <div className="flex flex-col items-center gap-2 bg-surface rounded-xl p-4 text-center">
                    <Bath size={20} className="text-primary" />
                    <span className="text-sm font-medium text-ink">
                      {listing.bathrooms} {listing.bathrooms === 1 ? 'Bathroom' : 'Bathrooms'}
                    </span>
                  </div>
                )}
                {listing.area && (
                  <div className="flex flex-col items-center gap-2 bg-surface rounded-xl p-4 text-center">
                    <Maximize2 size={20} className="text-primary" />
                    <span className="text-sm font-medium text-ink">{listing.area}</span>
                  </div>
                )}
                {listing.yearBuilt && (
                  <div className="flex flex-col items-center gap-2 bg-surface rounded-xl p-4 text-center">
                    <Calendar size={20} className="text-primary" />
                    <span className="text-sm font-medium text-ink">Built {listing.yearBuilt}</span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-3">About this property</h2>
                <p className="text-ink-secondary text-sm leading-relaxed">{listing.description}</p>
              </div>

              {/* Amenities */}
              {listing.amenities.length > 0 && (
                <div>
                  <h2 className="font-serif text-xl text-ink mb-4">Amenities</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {listing.amenities.map((name) => (
                      <div key={name} className="flex items-center gap-2 text-sm text-ink-secondary">
                        <AmenityIcon name={name} />
                        {name}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Map placeholder */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Location</h2>
                <div className="relative h-56 rounded-xl bg-surface flex flex-col items-center justify-center gap-2 border border-surface">
                  <MapPin size={28} className="text-muted" />
                  <p className="text-sm text-ink-secondary">
                    {listing.locality}, {listing.county}
                  </p>
                  <p className="text-xs text-muted">Interactive map coming soon</p>
                </div>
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
          {similar.length > 0 && (
            <section className="mt-16">
              <h2 className="font-serif text-2xl text-ink mb-6">Similar Properties</h2>
              <PropertyGrid properties={similar} columns={3} />
            </section>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
