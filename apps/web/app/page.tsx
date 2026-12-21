import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Building2,
  MapPin,
  ShieldCheck,
  Users,
  Home,
  Key,
  Trees,
  Building,
  Hotel,
  Layers,
  Search,
  Eye,
  MessageCircle,
  BadgeCheck,
  Headphones,
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SearchBar } from '../components/property/SearchBar';
import { PropertyGrid } from '../components/property/PropertyGrid';
import { ButtonLink } from '../components/ui/Button';
import type { PropertyCardProps } from '../components/property/PropertyCard';

// ─── Data ────────────────────────────────────────────────────────────────────

const categoryQuickLinks = [
  { label: 'Houses for Rent', href: '/rent',       icon: Home },
  { label: 'For Sale',        href: '/buy',        icon: Key },
  { label: 'Land',            href: '/land',       icon: Trees },
  { label: 'Commercial',      href: '/commercial', icon: Building },
  { label: 'Short Stay',      href: '/short-stay', icon: Hotel },
  { label: 'Developments',    href: '/developments', icon: Layers },
];

const statsItems = [
  { label: '10,000+ Properties', icon: Building2 },
  { label: '47 Counties',        icon: MapPin },
  { label: 'Verified Listings',  icon: ShieldCheck },
  { label: 'Trusted by Kenyans', icon: Users },
];

const propertyCategories = [
  { label: 'Houses for Rent', href: '/rent',         icon: Home },
  { label: 'For Sale',        href: '/buy',          icon: Key },
  { label: 'Land',            href: '/land',         icon: Trees },
  { label: 'Commercial',      href: '/commercial',   icon: Building },
  { label: 'Short Stay',      href: '/short-stay',   icon: Hotel },
  { label: 'Developments',    href: '/developments', icon: Layers },
];

const featuredProperties: PropertyCardProps[] = [
  {
    id: 'demo-1',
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
    id: 'demo-2',
    slug: 'demo-4bed-karen-nairobi',
    title: '4-Bedroom Family House in Karen',
    imageUrl: '/images/properties/house-exterior.jpg',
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
    id: 'demo-3',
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
  {
    id: 'demo-4',
    slug: 'demo-commercial-cbd-nairobi',
    title: 'Prime Commercial Space, CBD Nairobi',
    imageUrl: '/images/properties/commercial.jpg',
    category: 'COMMERCIAL',
    priceAmount: '250000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'CBD',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-5',
    slug: 'demo-5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: '/images/properties/land-field.jpg',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    status: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-6',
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
];

const latestListings: PropertyCardProps[] = [
  {
    id: 'demo-7',
    slug: 'demo-3bed-lavington-nairobi',
    title: '3-Bedroom Townhouse, Lavington',
    imageUrl: '/images/properties/townhouse.jpg',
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
    id: 'demo-8',
    slug: 'demo-beachfront-diani-kwale',
    title: 'Beachfront Cottage, Diani',
    imageUrl: '/images/properties/beach-cottage.jpg',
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
    id: 'demo-9',
    slug: 'demo-warehouse-mlolongo-machakos',
    title: 'Industrial Warehouse, Mlolongo',
    imageUrl: '/images/properties/warehouse.jpg',
    category: 'COMMERCIAL',
    priceAmount: '350000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Mlolongo',
    status: 'PUBLISHED',
    isDemo: true,
  },
];

const popularLocations = [
  { name: 'Nairobi',    count: '4,200+', photo: '/images/hero/nairobi-skyline.jpg' },
  { name: 'Mombasa',    count: '1,800+', photo: '/images/properties/mombasa.jpg' },
  { name: 'Kisumu',     count: '620+',   photo: '/images/properties/lakeside.jpg' },
  { name: 'Nakuru',     count: '480+',   photo: '/images/properties/nakuru.jpg' },
  { name: 'Karen',      count: '310+',   photo: '/images/properties/house-exterior.jpg' },
  { name: 'Westlands',  count: '540+',   photo: '/images/properties/modern-house.jpg' },
  { name: 'Kilimani',   count: '390+',   photo: '/images/properties/studio.jpg' },
  { name: 'Thika',      count: '260+',   photo: '/images/properties/land-field.jpg' },
];

const premiumDevelopments = [
  {
    id: 'dev-1',
    name: 'The Ridgeview Residences',
    location: 'Runda, Nairobi',
    priceRange: 'KES 18M – 45M',
    photo: '/images/properties/villa.jpg',
  },
  {
    id: 'dev-2',
    name: 'Azure Ocean Suites',
    location: 'Nyali, Mombasa',
    priceRange: 'KES 8M – 22M',
    photo: '/images/properties/development.jpg',
  },
];

const howItWorksSteps = [
  {
    num: '01',
    icon: Search,
    title: 'Search',
    description:
      'Enter a location, property type or keyword to explore thousands of verified listings across Kenya.',
  },
  {
    num: '02',
    icon: Eye,
    title: 'Discover',
    description:
      'Browse detailed listings with photos, pricing, specifications and neighbourhood information.',
  },
  {
    num: '03',
    icon: MessageCircle,
    title: 'Connect',
    description:
      'Reach out to verified landlords, agents and developers directly — no hidden middlemen.',
  },
];

const whyKejaLens = [
  {
    icon: ShieldCheck,
    title: 'Verified Listings',
    description:
      'Every property goes through a verification process to protect buyers and renters from fraud.',
  },
  {
    icon: BadgeCheck,
    title: 'Transparent Pricing',
    description:
      'Prices displayed in KES with no hidden fees — what you see is what you negotiate from.',
  },
  {
    icon: MapPin,
    title: 'Kenya-First',
    description:
      'Built specifically for the Kenyan market, with county-level search and local expertise.',
  },
  {
    icon: Headphones,
    title: 'Expert Support',
    description:
      'Our team is on hand to help at every step, from search to signing.',
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* 1. Navbar */}
      <Navbar />

      <main>
        {/* 2. Hero */}
        <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4">
          {/* Background image */}
          <Image
            src="/images/properties/commercial.jpg"
            alt="Kenyan cityscape"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          {/* Dark gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/50 to-black/70" />

          {/* Content */}
          <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center gap-6">
            <Image
              src="/brand/logo.png"
              alt="KejaLens™"
              width={2172}
              height={724}
              priority
              className="h-16 w-auto object-contain"
            />
            <span className="text-sm tracking-widest font-medium text-accent uppercase">
              Kenya Property, Made Clearer
            </span>
            <h1 className="font-serif text-4xl md:text-6xl text-white leading-tight">
              Find a Place That Feels Like Yours
            </h1>
            <p className="text-white/80 text-base md:text-lg max-w-xl">
              Discover homes, rentals, land and commercial spaces across Kenya — verified listings,
              transparent pricing.
            </p>

            {/* Search bar */}
            <div className="w-full max-w-2xl">
              <SearchBar />
            </div>

            {/* Category quick-link pills */}
            <div className="flex flex-wrap justify-center gap-2 mt-2">
              {categoryQuickLinks.map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 backdrop-blur text-white text-sm font-medium px-4 py-2 rounded-full border border-white/20 transition-colors duration-150"
                >
                  <Icon size={14} />
                  {label}
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Stats bar */}
        <section className="bg-primary text-white py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {statsItems.map(({ label, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-2">
                  <Icon size={28} className="opacity-80" />
                  <span className="text-base font-semibold">{label}</span>
                </div>
              ))}
            </div>
            <p className="mt-5 text-center text-xs italic text-white/50">
              Figures illustrative — updated at launch.
            </p>
          </div>
        </section>

        {/* 4. Property Categories */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-10">Browse by Category</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {propertyCategories.map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex flex-col items-center gap-3 bg-surface rounded-xl p-6 text-center hover:shadow-md transition-shadow duration-200 group"
                >
                  <Icon size={28} className="text-accent group-hover:scale-110 transition-transform duration-150" />
                  <span className="text-sm font-semibold text-ink">{label}</span>
                  <span className="text-xs text-primary font-medium">Browse →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Featured Properties */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink mb-8">Featured Properties</h2>
            <PropertyGrid properties={featuredProperties} columns={3} />
            <div className="mt-10 flex justify-center">
              <ButtonLink href="/explore" variant="secondary" size="md">
                View All Properties
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* 6. Popular Locations */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink mb-8">Popular Locations</h2>
            {/* Scrollable on mobile, 4-col grid on desktop */}
            <div className="flex gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-4 md:overflow-visible md:pb-0">
              {popularLocations.map(({ name, count, photo }) => (
                <Link
                  key={name}
                  href={`/properties?location=${encodeURIComponent(name)}`}
                  className="relative shrink-0 w-48 md:w-auto h-48 rounded-xl overflow-hidden group"
                >
                  <Image
                    src={photo}
                    alt={name}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 192px, 25vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-4">
                    <p className="text-white font-serif text-lg leading-tight">{name}</p>
                    <p className="text-white/70 text-xs mt-0.5">{count} properties</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Latest Listings */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink mb-8">Latest Listings</h2>
            <PropertyGrid properties={latestListings} columns={3} />
          </div>
        </section>

        {/* 8. Premium Developments */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink mb-8">Premium Developments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {premiumDevelopments.map(({ id, name, location, priceRange, photo }) => (
                <div
                  key={id}
                  className="relative h-72 rounded-2xl overflow-hidden group"
                >
                  <Image
                    src={photo}
                    alt={name}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
                  <div className="absolute bottom-0 left-0 p-6 flex flex-col gap-3">
                    <div>
                      <h3 className="text-white font-serif text-2xl">{name}</h3>
                      <p className="text-white/70 text-sm mt-1">{location}</p>
                      <p className="text-accent font-semibold text-sm mt-1">{priceRange}</p>
                    </div>
                    <ButtonLink href="/developments" variant="primary" size="sm">
                      View Development
                    </ButtonLink>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 9. How It Works */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-12">How It Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              {howItWorksSteps.map(({ num, icon: Icon, title, description }) => (
                <div key={num} className="flex flex-col items-center text-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center">
                      <Icon size={28} className="text-accent" />
                    </div>
                    <span className="absolute -top-2 -right-2 bg-accent text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                      {num.replace('0', '')}
                    </span>
                  </div>
                  <h3 className="font-semibold text-ink text-lg">{title}</h3>
                  <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Why KejaLens */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-12">Why KejaLens</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {whyKejaLens.map(({ icon: Icon, title, description }) => (
                <div key={title} className="flex flex-col gap-3">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Icon size={22} className="text-primary" />
                  </div>
                  <h3 className="font-semibold text-ink">{title}</h3>
                  <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 11. For Agents & Owners */}
        <section className="bg-ink py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Left */}
              <div className="flex flex-col gap-4">
                <h2 className="font-serif text-3xl text-white">List Your Property</h2>
                <p className="text-white/70 text-sm leading-relaxed">
                  Reach thousands of verified buyers and renters across Kenya. Post your property
                  today and get enquiries fast.
                </p>
                <div>
                  <ButtonLink href="/register" variant="primary" size="md">
                    Get Started — It&apos;s Free
                  </ButtonLink>
                </div>
              </div>
              {/* Right */}
              <div className="flex flex-col gap-4 md:border-l md:border-white/10 md:pl-8">
                <h2 className="font-serif text-3xl text-white">Join as an Agent</h2>
                <p className="text-white/70 text-sm leading-relaxed">
                  Grow your business on KejaLens. Manage listings, track leads and build your
                  reputation with Kenyan property seekers.
                </p>
                <div>
                  <ButtonLink
                    href="/register"
                    variant="secondary"
                    size="md"
                    className="border-white/40 text-white hover:bg-white/10"
                  >
                    Join as an Agent
                  </ButtonLink>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <Footer />
    </>
  );
}
