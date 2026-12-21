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
  Wifi,
  Car,
  Shield,
  Zap,
  Droplets,
  Trees,
  UtensilsCrossed,
  Dumbbell,
} from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { PropertyGrid } from '../../../components/property/PropertyGrid';
import type { PropertyCardProps } from '../../../components/property/PropertyCard';

export const dynamic = 'force-static';

// Every slug referenced by a PropertyCard anywhere in the demo dataset must be
// listed here so the static export emits a page for each listing link.
export async function generateStaticParams() {
  return [
    'demo-apartment-westlands',
    'demo-house-karen',
    'demo-apartment-nyali',
    'demo-3bed-westlands-nairobi',
    'demo-4bed-karen-nairobi',
    'demo-2bed-nyali-mombasa',
    'demo-commercial-cbd-nairobi',
    'demo-5acre-limuru-kiambu',
    'demo-studio-kilimani-nairobi',
    'demo-3bed-lavington-nairobi',
    'demo-beachfront-diani-kwale',
    'demo-warehouse-mlolongo-machakos',
    'demo-5bed-runda-nairobi',
    'demo-4bed-nyali-mombasa',
    'demo-2bed-thika-road-nairobi',
    'demo-studio-airbnb-kilimani',
    'demo-lakeside-kisumu',
    'demo-serviced-apt-upperhill',
    'demo-2acre-thika-kiambu',
    'demo-halfacre-ruiru-kiambu',
    'demo-10acre-kajiado',
    'demo-office-westlands-nairobi',
    'demo-retail-kisumu',
    'demo-ridgeview-runda-nairobi',
    'demo-azure-ocean-nyali',
    'demo-greenpark-athi-river',
  ].map((slug) => ({ slug }));
}

export const metadata: Metadata = {
  title: 'Property Detail | KejaLens',
  description: 'View property details, images, amenities and contact the agent on KejaLens.',
};

const similarProperties: PropertyCardProps[] = [
  {
    id: 'sim-1',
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
    id: 'sim-2',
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
    id: 'sim-3',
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
];

const amenities = [
  { icon: Wifi, label: 'Fibre Internet' },
  { icon: Car, label: 'Parking' },
  { icon: Shield, label: '24/7 Security' },
  { icon: Zap, label: 'Backup Power' },
  { icon: Droplets, label: 'Borehole Water' },
  { icon: Trees, label: 'Landscaped Gardens' },
  { icon: UtensilsCrossed, label: "Chef's Kitchen" },
  { icon: Dumbbell, label: 'Gym Access' },
];

export default function PropertyDetailPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          {/* Gallery */}
          <div className="grid grid-cols-3 grid-rows-2 gap-3 h-[420px] rounded-2xl overflow-hidden">
            {/* Large image */}
            <div className="col-span-2 row-span-2 relative">
              <Image
                src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80"
                alt="Property main image"
                fill
                priority
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 66vw"
              />
            </div>
            {/* Small top-right */}
            <div className="relative">
              <Image
                src="https://images.unsplash.com/photo-1600596542815-0c92b4ced5e9?w=800&q=80"
                alt="Property interior"
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
            {/* Small bottom-right */}
            <div className="relative">
              <Image
                src="https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&q=80"
                alt="Property bedroom"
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
                  <Badge variant="accent">Rental</Badge>
                  <Badge variant="success">Verified</Badge>
                  <Badge variant="neutral">Demo</Badge>
                </div>
                <h1 className="font-serif text-3xl text-ink">
                  4-Bedroom Family House, Karen
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink-secondary text-sm">
                  <MapPin size={14} className="shrink-0" />
                  Karen, Nairobi County
                </p>
                <p className="mt-3 text-2xl font-semibold text-primary">KES 180,000 / month</p>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: BedDouble, label: '4 Bedrooms' },
                  { icon: Bath, label: '3 Bathrooms' },
                  { icon: Maximize2, label: '320 m²' },
                  { icon: Calendar, label: 'Built 2019' },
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
                  This spacious 4-bedroom family home is set within a secure gated community in Karen,
                  Nairobi. The property features an open-plan living and dining area, a modern kitchen
                  with granite countertops, and a master suite with an en-suite bathroom. The well-maintained
                  garden is ideal for families, and the double garage provides ample parking. Located minutes
                  from Karen shopping centre, international schools and Langata Road.
                </p>
                <p className="mt-3 text-xs text-muted italic">
                  This is demonstration content. Property details are illustrative only.
                </p>
              </div>

              {/* Amenities */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Amenities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {amenities.map(({ icon: Icon, label }) => (
                    <div key={label} className="flex items-center gap-2 text-sm text-ink-secondary">
                      <Icon size={16} className="text-primary shrink-0" />
                      {label}
                    </div>
                  ))}
                </div>
              </div>

              {/* Map */}
              <div>
                <h2 className="font-serif text-xl text-ink mb-4">Location</h2>
                <div className="relative h-56 rounded-xl overflow-hidden border border-surface">
                  <iframe
                    title="Property location map"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                    src="https://maps.google.com/maps?q=Karen,Nairobi,Kenya&z=14&output=embed"
                  />
                </div>
                <p className="mt-2 text-xs text-muted">Karen, Nairobi County</p>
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
                      placeholder="I am interested in this property..."
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                    />
                  </div>
                  <Button variant="primary" size="md" type="submit">
                    Send Enquiry
                  </Button>
                  <a
                    href="https://wa.me/254748255466?text=I%20am%20interested%20in%20this%20property%20on%20KejaLens"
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
                    <span className="text-xl font-serif text-ink-secondary">JM</span>
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm">KejaLens Team</p>
                    <p className="text-xs text-ink-secondary">Ellines Tech</p>
                    <a href="tel:+254728807213" className="text-xs text-ink-secondary hover:text-primary transition-colors mt-0.5 block">+254 728 807 213</a>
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
