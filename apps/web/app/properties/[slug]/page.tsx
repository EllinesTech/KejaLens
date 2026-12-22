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
import PropertyMapLoader from '../../../components/map/PropertyMapLoader';

export const dynamic = 'force-static';

const categoryLabels: Record<PropertyCardProps['category'], string> = {
  RENTAL: 'Rental',
  SALE: 'For Sale',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

const demoProperties: PropertyCardProps[] = [
  {
    id: 'detail-apartment-westlands',
    slug: 'demo-apartment-westlands',
    title: '3-Bedroom Apartment in Westlands',
    imageUrl: '/images/properties/modern-house.jpg',
    category: 'RENTAL',
    priceAmount: '85000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    subArea: 'Westlands',
    lat: -1.2675,
    lng: 36.8065,
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-house-karen',
    slug: 'demo-house-karen',
    title: '4-Bedroom Family House, Karen',
    imageUrl: '/images/properties/house-exterior.jpg',
    category: 'RENTAL',
    priceAmount: '180000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    subArea: 'Langata',
    lat: -1.3197,
    lng: 36.7078,
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-apartment-nyali',
    slug: 'demo-apartment-nyali',
    title: '2-Bedroom Apartment, Nyali',
    imageUrl: '/images/properties/apartment-interior.jpg',
    category: 'RENTAL',
    priceAmount: '55000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    subArea: 'Nyali',
    lat: -4.0447,
    lng: 39.686,
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-3bed-westlands-nairobi',
    slug: 'demo-3bed-westlands-nairobi',
    title: '3-Bedroom Apartment in Westlands',
    imageUrl: '/images/properties/modern-house.jpg',
    category: 'RENTAL',
    priceAmount: '85000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    subArea: 'Westlands',
    lat: -1.2675,
    lng: 36.8065,
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-4bed-karen-nairobi',
    slug: 'demo-4bed-karen-nairobi',
    title: '4-Bedroom Family House in Karen',
    imageUrl: '/images/properties/house-exterior.jpg',
    category: 'RENTAL',
    priceAmount: '180000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    subArea: 'Langata',
    lat: -1.3197,
    lng: 36.7078,
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-3bed-lavington-nairobi',
    slug: 'demo-3bed-lavington-nairobi',
    title: '3-Bedroom Townhouse, Lavington',
    imageUrl: '/images/properties/townhouse.jpg',
    category: 'SALE',
    priceAmount: '14500000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Lavington',
    subArea: 'Dagoretti North',
    lat: -1.268,
    lng: 36.78,
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-5bed-runda-nairobi',
    slug: 'demo-5bed-runda-nairobi',
    title: '5-Bedroom Villa, Runda',
    imageUrl: '/images/properties/villa.jpg',
    category: 'SALE',
    priceAmount: '45000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    subArea: 'Ruaraka',
    lat: -1.222,
    lng: 36.829,
    bedrooms: 5,
    bathrooms: 4,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-2bed-thika-road-nairobi',
    slug: 'demo-2bed-thika-road-nairobi',
    title: '2-Bedroom Apartment, Thika Road',
    imageUrl: '/images/properties/apartment-interior.jpg',
    category: 'SALE',
    priceAmount: '7500000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kasarani',
    subArea: 'Kasarani',
    lat: -1.221,
    lng: 36.896,
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-2bed-nyali-mombasa',
    slug: 'demo-2bed-nyali-mombasa',
    title: '2-Bedroom Apartment, Nyali',
    imageUrl: '/images/properties/apartment-interior.jpg',
    category: 'RENTAL',
    priceAmount: '55000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    subArea: 'Nyali',
    lat: -4.0447,
    lng: 39.686,
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-4bed-nyali-mombasa',
    slug: 'demo-4bed-nyali-mombasa',
    title: '4-Bedroom Maisonette, Nyali',
    imageUrl: '/images/properties/development.jpg',
    category: 'SALE',
    priceAmount: '22000000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    subArea: 'Nyali',
    lat: -4.0447,
    lng: 39.686,
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-studio-kilimani-nairobi',
    slug: 'demo-studio-kilimani-nairobi',
    title: '1-Bedroom Studio, Kilimani',
    imageUrl: '/images/properties/studio.jpg',
    category: 'RENTAL',
    priceAmount: '35000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    subArea: 'Dagoretti North',
    lat: -1.2921,
    lng: 36.784,
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-studio-airbnb-kilimani',
    slug: 'demo-studio-airbnb-kilimani',
    title: 'Modern Studio, Kilimani',
    imageUrl: '/images/properties/luxury-apartment.jpg',
    category: 'SHORT_STAY',
    priceAmount: '4500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    subArea: 'Dagoretti North',
    lat: -1.2921,
    lng: 36.784,
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-serviced-apt-upperhill',
    slug: 'demo-serviced-apt-upperhill',
    title: 'Serviced Apartment, Upper Hill',
    imageUrl: '/images/properties/serviced-apartment.jpg',
    category: 'SHORT_STAY',
    priceAmount: '7500',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Upper Hill',
    subArea: 'Kibra',
    lat: -1.2921,
    lng: 36.81,
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-5acre-limuru-kiambu',
    slug: 'demo-5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: '/images/properties/land-field.jpg',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    subArea: 'Limuru',
    lat: -1.111,
    lng: 36.64,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-2acre-thika-kiambu',
    slug: 'demo-2acre-thika-kiambu',
    title: '2-Acre Plot, Thika',
    imageUrl: '/images/properties/land.jpg',
    category: 'LAND',
    priceAmount: '4800000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Thika',
    subArea: 'Thika Town',
    lat: -1.045,
    lng: 37.09,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-halfacre-ruiru-kiambu',
    slug: 'demo-halfacre-ruiru-kiambu',
    title: '0.5-Acre Residential Plot, Ruiru',
    imageUrl: '/images/properties/land-plot.jpg',
    category: 'LAND',
    priceAmount: '2200000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Ruiru',
    subArea: 'Ruiru',
    lat: -1.05,
    lng: 36.97,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-10acre-kajiado',
    slug: 'demo-10acre-kajiado',
    title: '10-Acre Farm Land, Kajiado',
    imageUrl: '/images/properties/farm-land.jpg',
    category: 'LAND',
    priceAmount: '18500000',
    currency: 'KES',
    county: 'Kajiado',
    locality: 'Kitengela',
    subArea: 'Kajiado East',
    lat: -1.857,
    lng: 36.94,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-office-westlands-nairobi',
    slug: 'demo-office-westlands-nairobi',
    title: 'Modern Office Suite, Westlands',
    imageUrl: '/images/about/office.jpg',
    category: 'COMMERCIAL',
    priceAmount: '120000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    subArea: 'Westlands',
    lat: -1.2675,
    lng: 36.8065,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-retail-kisumu',
    slug: 'demo-retail-kisumu',
    title: 'Retail Unit, Kisumu CBD',
    imageUrl: '/images/properties/retail.jpg',
    category: 'COMMERCIAL',
    priceAmount: '80000',
    currency: 'KES',
    county: 'Kisumu',
    locality: 'CBD',
    subArea: 'Kisumu Central',
    lat: -0.1022,
    lng: 34.768,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-warehouse-mlolongo-machakos',
    slug: 'demo-warehouse-mlolongo-machakos',
    title: 'Industrial Warehouse, Mlolongo',
    imageUrl: '/images/properties/warehouse.jpg',
    category: 'COMMERCIAL',
    priceAmount: '350000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Mlolongo',
    subArea: 'Mavoko',
    lat: -1.258,
    lng: 36.98,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-commercial-cbd-nairobi',
    slug: 'demo-commercial-cbd-nairobi',
    title: 'Prime Commercial Space, CBD Nairobi',
    imageUrl: '/images/properties/commercial.jpg',
    category: 'COMMERCIAL',
    priceAmount: '250000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'CBD',
    subArea: 'Starehe',
    lat: -1.286,
    lng: 36.817,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-ridgeview-runda-nairobi',
    slug: 'demo-ridgeview-runda-nairobi',
    title: 'The Ridgeview Residences, Runda',
    imageUrl: '/images/properties/villa.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '18000000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Runda',
    subArea: 'Ruaraka',
    lat: -1.222,
    lng: 36.829,
    bedrooms: 3,
    bathrooms: 3,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-azure-ocean-nyali',
    slug: 'demo-azure-ocean-nyali',
    title: 'Azure Ocean Suites, Nyali',
    imageUrl: '/images/properties/development.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '8000000',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    subArea: 'Nyali',
    lat: -4.0447,
    lng: 39.686,
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-greenpark-athi-river',
    slug: 'demo-greenpark-athi-river',
    title: 'Green Park Estate, Athi River',
    imageUrl: '/images/properties/townhouse.jpg',
    category: 'DEVELOPMENT',
    priceAmount: '6500000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Athi River',
    subArea: 'Mavoko',
    lat: -1.445,
    lng: 36.96,
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-beachfront-diani-kwale',
    slug: 'demo-beachfront-diani-kwale',
    title: 'Beachfront Cottage, Diani',
    imageUrl: '/images/properties/beach-cottage.jpg',
    category: 'SHORT_STAY',
    priceAmount: '12000',
    currency: 'KES',
    county: 'Kwale',
    locality: 'Diani',
    subArea: 'Msambweni',
    lat: -4.283,
    lng: 39.596,
    bedrooms: 2,
    bathrooms: 1,
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'detail-lakeside-kisumu',
    slug: 'demo-lakeside-kisumu',
    title: 'Lakeside Retreat, Kisumu',
    imageUrl: '/images/properties/lakeside.jpg',
    category: 'SHORT_STAY',
    priceAmount: '8000',
    currency: 'KES',
    county: 'Kisumu',
    locality: 'Milimani',
    subArea: 'Kisumu Central',
    lat: -0.1022,
    lng: 34.76,
    bedrooms: 2,
    bathrooms: 2,
    status: 'PUBLISHED',
    isDemo: true,
  },
];

const similarProperties: PropertyCardProps[] = [
  {
    id: 'sim-1',
    slug: 'demo-3bed-westlands-nairobi',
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
    slug: 'demo-studio-kilimani-nairobi',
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
    slug: 'demo-2bed-nyali-mombasa',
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

export async function generateStaticParams() {
  return demoProperties.map((property) => ({ slug: property.slug }));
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

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const property =
    demoProperties.find((candidate) => candidate.slug === slug) ?? demoProperties[1];
  const priceSuffixText = priceSuffix(property.category);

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
                src="/images/properties/villa.jpg"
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
                src="/images/properties/modern-house.jpg"
                alt="Property interior"
                fill
                className="object-cover"
                sizes="33vw"
              />
            </div>
            {/* Small bottom-right */}
            <div className="relative">
              <Image
                src="/images/properties/apartment-interior.jpg"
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
                  <Badge variant="accent">{categoryLabels[property.category]}</Badge>
                  <Badge variant="success">Verified</Badge>
                  <Badge variant="neutral">Demo</Badge>
                </div>
                <h1 className="font-serif text-3xl text-ink">
                  {property.title}
                </h1>
                <p className="mt-2 flex items-center gap-1.5 text-ink-secondary text-sm">
                  <MapPin size={14} className="shrink-0" />
                  {property.locality}, {property.county} County
                </p>
                <p className="mt-3 text-2xl font-semibold text-primary">
                  {property.currency} {formatPrice(property.priceAmount)}
                  {priceSuffixText}
                </p>
              </div>

              {/* Key stats */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: BedDouble, label: `${property.bedrooms ?? 4} Bedrooms` },
                  { icon: Bath, label: `${property.bathrooms ?? 3} Bathrooms` },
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
                  This spacious home is set within a secure gated community in {property.locality},
                  {` ${property.county}`}. The property features an open-plan living and dining area, a modern kitchen
                  with granite countertops, and a master suite with an en-suite bathroom. The well-maintained
              garden is ideal for families, and the double garage provides ample parking.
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
                <PropertyMapLoader
                  latitude={property.lat ?? null}
                  longitude={property.lng ?? null}
                  countyName={property.county}
                  title={property.title}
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
