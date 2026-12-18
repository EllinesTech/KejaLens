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
    id: 'demo-2',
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
    id: 'demo-3',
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
    id: 'demo-4',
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
    id: 'demo-5',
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
    id: 'demo-6',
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
];

const latestListings: PropertyCardProps[] = [
  {
    id: 'demo-7',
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
    id: 'demo-8',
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
    id: 'demo-9',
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
];

const popularLocations = [
  {
    name: 'Nairobi',
    count: '4,200+',
    photo: 'photo-1611348524140-53c9a25263d6?w=600&q=80',
  },
  {
    name: 'Mombasa',
    count: '1,800+',
    photo: 'photo-1589308078059-be1415eab4c3?w=600&q=80',
  },
  {
    name: 'Kisumu',
    count: '620+',
    photo: 'photo-1534430480872-3498386e7856?w=600&q=80',
  },
  {
    name: 'Nakuru',
    count: '480+',
    photo: 'photo-1559827260-dc66d52bef19?w=600&q=80',
  },
  {
    name: 'Karen',
    count: '310+',
    photo: 'photo-1570129477492-45c003dc604f?w=600&q=80',
  },
  {
    name: 'Westlands',
    count: '540+',
    photo: 'photo-1600596542815-0c92b4ced5e9?w=600&q=80',
  },
  {
    name: 'Kilimani',
    count: '390+',
    photo: 'photo-1600047509807-ba8f99d2cdde?w=600&q=80',
  },
  {
    name: 'Thika',
    count: '260+',
    photo: 'photo-1582407947304-fd86f028f716?w=600&q=80',
  },
];

const premiumDevelopments = [
  {
    id: 'dev-1',
    name: 'The Ridgeview Residences',
    location: 'Runda, Nairobi',
    priceRange: 'KES 18M – 45M',
    photo: 'photo-1600585154340-be6161a56a0c?w=1200&q=80',
  },
  {
    id: 'dev-2',
    name: 'Azure Ocean Suites',
    location: 'Nyali, Mombasa',
    priceRange: 'KES 8M – 22M',
    photo: 'photo-1545324418-cc1a3fa10c00?w=1200&q=80',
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
            src="https://images.unsplash.com/photo-1486325212027-8081e485255e?w=1600&q=80"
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
                    src={`https://images.unsplash.com/${photo}`}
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
                    src={`https://images.unsplash.com/${photo}`}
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
