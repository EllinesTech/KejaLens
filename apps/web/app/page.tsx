import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  MapPin,
  ShieldCheck,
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
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { HeroSearchWidget } from '../components/property/HeroSearchWidget';
import { PropertyGrid } from '../components/property/PropertyGrid';
import { ButtonLink } from '../components/ui/Button';
import type { PropertyCardProps } from '../components/property/PropertyCard';
import { COUNTY_NAMES } from '../lib/counties';

// ─── Data ────────────────────────────────────────────────────────────────────

// Hero trust row: each claim maps to behaviour that exists in the product today —
// listings move PENDING_REVIEW → PUBLISHED after review, prices render in KES,
// search covers all 47 counties, and listing pages link straight to WhatsApp/email.
const heroTrustItems = [
  { label: 'Verified Listings', icon: ShieldCheck },
  { label: 'Transparent Pricing', icon: BadgeCheck },
  { label: 'All 47 Counties', icon: MapPin },
  { label: 'Local Support', icon: MessageCircle },
];
// Pre-filled searches offered as pills under the hero widget. Every href uses
// filter params the results grid consumes (category/county/subArea/type).
const popularSearches = [
  { label: 'Houses in Nairobi', href: '/explore?category=RENTAL&county=Nairobi&type=houses' },
  {
    label: 'Apartments in Westlands',
    href: '/explore?category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments',
  },
  { label: 'Land in Kiambu', href: '/explore?category=LAND&county=Kiambu' },
  {
    label: 'Mansions in Karen',
    href: '/explore?category=RENTAL&county=Nairobi&subArea=Karen&type=mansions',
  },
  { label: 'Houses in Nyeri', href: '/explore?category=RENTAL&county=Nyeri&type=houses' },
  {
    label: 'Holiday homes in Mombasa',
    href: '/explore?category=SHORT_STAY&county=Mombasa&type=holiday-homes',
  },
];

const propertyCategories = [
  {
    label: 'Houses for Rent',
    href: '/rent',
    icon: Home,
    photo: '/images/properties/modern-house.jpg',
    photoAlt: 'Modern minimalist house exterior representing rental homes in Nairobi',
  },
  {
    label: 'For Sale',
    href: '/buy',
    icon: Key,
    photo: '/images/properties/house-exterior.jpg',
    photoAlt: 'Residential house exterior representing homes listed for sale',
  },
  {
    label: 'Land',
    href: '/land',
    icon: Trees,
    photo: '/images/properties/land-field.jpg',
    photoAlt: 'Open countryside land parcel ready for development in Kenya',
  },
  {
    label: 'Commercial',
    href: '/commercial',
    icon: Building,
    photo: '/images/properties/commercial.jpg',
    photoAlt: 'Modern commercial office building representing commercial spaces',
  },
  {
    label: 'Short Stay',
    href: '/short-stay',
    icon: Hotel,
    photo: '/images/properties/short-stay.jpg',
    photoAlt: 'Bright furnished apartment interior for short-stay accommodation',
  },
  {
    label: 'Developments',
    href: '/developments',
    icon: Layers,
    photo: '/images/properties/development.jpg',
    photoAlt: 'Modern residential development under construction in Kenya',
  },
];

const featuredProperties: PropertyCardProps[] = [
  {
    id: 'prop-3bed-westlands',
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
  },
  {
    id: 'prop-4bed-karen',
    slug: '4bed-karen-nairobi',
    title: '4-Bedroom Family House, Karen',
    imageUrl: '/images/properties/house-exterior.jpg',
    category: 'RENTAL',
    priceAmount: '180000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
  },
  {
    id: 'prop-2bed-nyali-rental',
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
  },
  {
    id: 'prop-commercial-cbd',
    slug: 'commercial-cbd-nairobi',
    title: 'Prime Commercial Space, CBD Nairobi',
    imageUrl: '/images/properties/commercial.jpg',
    category: 'COMMERCIAL',
    priceAmount: '250000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'CBD',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-5acre-limuru',
    slug: '5acre-limuru-kiambu',
    title: '5-Acre Land Parcel, Limuru',
    imageUrl: '/images/properties/land-field.jpg',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    status: 'PUBLISHED',
  },
  {
    id: 'prop-studio-kilimani',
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
  },
];

const latestListings: PropertyCardProps[] = [
  {
    id: 'prop-3bed-lavington',
    slug: '3bed-lavington-nairobi',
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
  },
  {
    id: 'prop-beachfront-diani',
    slug: 'beachfront-diani-kwale',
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
  },
  {
    id: 'prop-warehouse-mlolongo',
    slug: 'warehouse-mlolongo-machakos',
    title: 'Industrial Warehouse, Mlolongo',
    imageUrl: '/images/properties/warehouse.jpg',
    category: 'COMMERCIAL',
    priceAmount: '350000',
    currency: 'KES',
    county: 'Machakos',
    locality: 'Mlolongo',
    status: 'PUBLISHED',
  },
];

const popularLocations = [
  {
    name: 'Nairobi',
    count: '4,200+',
    photo: '/images/contact/nairobi.jpg',
    photoAlt: 'Nairobi city skyline at dusk',
  },
  {
    name: 'Mombasa',
    count: '1,800+',
    photo: '/images/properties/mombasa.jpg',
    photoAlt: 'Coastal city waterfront representing Mombasa',
  },
  {
    name: 'Kisumu',
    count: '620+',
    photo: '/images/properties/lakeside.jpg',
    photoAlt: 'Lakeside shore scene representing Kisumu on Lake Victoria',
  },
  {
    name: 'Nakuru',
    count: '480+',
    photo: '/images/properties/nakuru.jpg',
    photoAlt: 'Flamingos on a Rift Valley lake representing Nakuru',
  },
  {
    name: 'Karen',
    count: '310+',
    photo: '/images/properties/villa.jpg',
    photoAlt: 'Luxury house exterior representing Karen, Nairobi',
  },
  {
    name: 'Westlands',
    count: '540+',
    photo: '/images/properties/townhouse.jpg',
    photoAlt: 'Modern apartment building in Westlands, Nairobi',
  },
  {
    name: 'Kilimani',
    count: '390+',
    photo: '/images/properties/luxury-apartment.jpg',
    photoAlt: 'Modern apartment interior representing Kilimani properties',
  },
  {
    name: 'Thika',
    count: '260+',
    photo: '/images/properties/farm-land.jpg',
    photoAlt: 'Open farmland fields near Thika, Kiambu County',
  },
];

const premiumDevelopments = [
  {
    id: 'dev-1',
    slug: 'ridgeview-runda-nairobi',
    name: 'The Ridgeview Residences',
    location: 'Runda, Nairobi',
    priceRange: 'KES 18M – 45M',
    photo: '/images/properties/villa.jpg',
    photoAlt: 'Luxury residential complex representing The Ridgeview Residences development',
  },
  {
    id: 'dev-2',
    slug: 'azure-ocean-nyali',
    name: 'Azure Ocean Suites',
    location: 'Nyali, Mombasa',
    priceRange: 'KES 8M – 22M',
    photo: '/images/properties/development.jpg',
    photoAlt: 'Modern oceanside development representing Azure Ocean Suites in Nyali',
  },
];

const howItWorksSteps = [
  {
    num: '01',
    icon: Search,
    title: 'Search',
    photo: '/images/people/man-advisor-courtyard.webp',
    photoAlt: 'Black Kenyan property advisor outdoors browsing listings on his phone',
    description:
      'Search by location, property type or keyword — county by county, across all 47 counties.',
  },
  {
    num: '02',
    icon: Eye,
    title: 'Discover',
    photo: '/images/people/woman-manager-office.webp',
    photoAlt: 'Black African woman property manager reviewing a listing in her office',
    description:
      'Open listings with photos, KES pricing and property details, each one reviewed before it was published.',
  },
  {
    num: '03',
    icon: MessageCircle,
    title: 'Connect',
    photo: '/images/people/beatrice-portrait.webp',
    photoAlt: 'Black African professional woman ready to connect with property seekers',
    description:
      'Message the landlord, agent or developer directly on WhatsApp or email from the listing page.',
  },
];

const whyKejaLens = [
  {
    icon: ShieldCheck,
    title: 'Reviewed Before Publish',
    description:
      'Every listing submission goes through KejaLens review before it appears in search results, so nothing reaches you unvetted.',
  },
  {
    icon: BadgeCheck,
    title: 'Transparent KES Pricing',
    description:
      'Prices are displayed in Kenya Shillings exactly as the lister set them — no hidden platform fees added on top.',
  },
  {
    icon: MapPin,
    title: 'County-Level Search',
    description:
      'Filter by locality and county across all 47 Kenyan counties, from Nairobi and Mombasa to the smallest county.',
  },
  {
    icon: MessageCircle,
    title: 'Direct WhatsApp & Email',
    description:
      'Every listing page carries the lister’s WhatsApp and email contact details, so you deal with them directly.',
  },
];

const lifestyleCards = [
  {
    photo: '/images/people/search-nairobi-on-the-move.png',
    photoAlt: 'Search Nairobi properties on the move',
    title: 'Search on the move',
    caption:
      'Browse rentals, land and commercial spaces from your phone, wherever in Kenya you are.',
  },
  {
    photo: '/images/people/warm-family-portrait.png',
    photoAlt: 'Warm African family portrait in a cozy living room',
    title: 'Room for the whole family',
    caption: 'Family homes, apartments and plots sized for real households and real budgets.',
  },
  {
    photo: '/images/people/woman-advisor-livingroom.webp',
    photoAlt: 'Smiling Black African woman property advisor in a bright living room',
    title: 'Move in on your terms',
    caption:
      'Compare short-stay and long-term options, then talk directly to the person who listed it.',
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <>
      {/* 1. Navbar */}
      <Navbar />

      <main>
        {/* 2. Hero — two-column on lg+, stacked below lg */}
        <section className="relative min-h-screen flex flex-col justify-center px-4 pt-16 pb-10 lg:px-8 lg:pt-24 lg:pb-24 overflow-hidden">
          {/* Background image */}
          <Image
            src="/images/hero/nairobi-skyline.jpg"
            alt="Nairobi skyline with the KICC tower rising over the city"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          {/* Emerald horizontal gradient overlay — keeps the search card legible */}
          <div className="absolute inset-0 bg-gradient-to-r from-night-deep via-night/80 to-[#065f46]/80" />
          {/* Subtle tech grid layer */}
          <div className="grid-overlay absolute inset-0 opacity-60" aria-hidden="true" />

          {/* Content */}
          <div className="relative z-10 mx-auto w-full max-w-7xl flex flex-col lg:flex-row lg:items-center lg:gap-12 hero-fade-up">
            {/* Left column: badge, headline, search, trust */}
            <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
              {/* Tagline badge */}
              <span className="inline-flex items-center border border-accent-light/40 bg-[#14532d] text-white/90 text-xs font-semibold uppercase tracking-[0.18em] px-3 py-1 rounded-full">
                Kenya Property, Made Clearer
              </span>

              <h1 className="font-serif text-4xl md:text-6xl text-white leading-tight max-w-2xl">
                Find a Place That Feels Like Yours
              </h1>
              <p className="text-white/80 text-base md:text-lg max-w-xl">
                Explore verified homes, land and commercial spaces across all 47 counties — priced
                in KES, no guesswork.
              </p>

              {/* Modern search widget: two-field card + category icon cards */}
              <div className="w-full max-w-xl rounded-2xl border border-accent-light/40">
                <HeroSearchWidget />
              </div>
              {/* Popular searches: each pill encodes real filters the grid understands */}
              <div className="w-full max-w-xl flex flex-wrap items-center justify-center lg:justify-start gap-2">
                {popularSearches.map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    className="bg-white/15 hover:bg-white/30 text-white/90 text-xs rounded-full px-3 py-1.5 border border-white/30"
                  >
                    {label}
                  </Link>
                ))}
              </div>

              {/* Trust row grounded in real product behaviour */}
              <ul className="mt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2">
                {heroTrustItems.map(({ label, icon: Icon }) => (
                  <li
                    key={label}
                    className="flex items-center gap-2 text-xs sm:text-sm text-white/80"
                  >
                    <Icon size={16} className="text-accent-light shrink-0" />
                    <span>{label}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right column: transparent cutout composited over the skyline */}
            <div className="hidden lg:flex items-end justify-end">
              <Image
                src="/images/people/smiling-woman-smartphone.png"
                alt="Woman smiling while browsing property listings on her smartphone"
                width={480}
                height={439}
                priority
                className="object-contain"
              />
            </div>
          </div>
        </section>

        {/* 4. Property Categories */}
        <section className="bg-background py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block text-center mb-2">Start where you are</span>
            <h2 className="font-serif text-3xl text-ink text-center mb-10">Browse by Category</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {propertyCategories.map(({ label, href, icon: Icon, photo, photoAlt }) => (
                <Link
                  key={href}
                  href={href}
                  className="hover-lift group relative h-44 md:h-52 rounded-2xl overflow-hidden ring-1 ring-surface"
                >
                  <Image
                    src={photo}
                    alt={photoAlt}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 1024px) 50vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  <div className="absolute top-3 left-3 glass-card bg-white/15 px-2.5 py-1.5 rounded-full">
                    <Icon size={16} className="text-white" />
                  </div>
                  <div className="absolute inset-x-0 bottom-0 p-4 flex flex-col items-start gap-0.5 text-left">
                    <span className="font-serif text-white text-lg leading-tight">{label}</span>
                    <span className="text-accent-light text-xs font-medium">Browse →</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Featured Properties */}
        <section className="bg-background pb-16 md:pb-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Handpicked on KejaLens</span>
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
        <section className="bg-surface py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">From Nairobi to the coast</span>
            <h2 className="font-serif text-3xl text-ink mb-8">Popular Locations</h2>
            {/* Scrollable on mobile, 4-col grid on desktop */}
            <div className="flex gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-4 md:overflow-visible md:pb-0">
              {popularLocations.map(({ name, count, photo, photoAlt }) => (
                <Link
                  key={name}
                  href={
                    COUNTY_NAMES.includes(name)
                      ? `/explore?county=${encodeURIComponent(name)}`
                      : `/explore?subArea=${encodeURIComponent(name)}`
                  }
                  className="hover-lift relative shrink-0 w-48 md:w-auto h-48 rounded-2xl overflow-hidden ring-1 ring-surface group"
                >
                  <Image
                    src={photo}
                    alt={photoAlt}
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
        <section className="bg-background py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Fresh off review</span>
            <h2 className="font-serif text-3xl text-ink mb-8">Latest Listings</h2>
            <PropertyGrid properties={latestListings} columns={3} />
          </div>
        </section>

        {/* 8. Premium Developments */}
        <section className="relative bg-night text-white py-16 md:py-20 overflow-hidden">
          <div
            className="glow-accent absolute -top-24 right-0 w-[32rem] h-[32rem]"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Off-plan and new builds</span>
            <h2 className="font-serif text-3xl text-white mb-8">Premium Developments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {premiumDevelopments.map(
                ({ id, slug, name, location, priceRange, photo, photoAlt }) => (
                  <div
                    key={id}
                    className="hover-lift relative h-72 rounded-2xl overflow-hidden ring-1 ring-white/15 group"
                  >
                    <Image
                      src={photo}
                      alt={photoAlt}
                      fill
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute bottom-0 left-0 p-6 flex flex-col gap-3">
                      <div>
                        <h3 className="text-white font-serif text-2xl">{name}</h3>
                        <p className="text-white/70 text-sm mt-1">{location}</p>
                        <p className="text-accent-light font-semibold text-sm mt-1">{priceRange}</p>
                      </div>
                      <ButtonLink href={`/properties/${slug}`} variant="primary" size="sm">
                        View Development
                      </ButtonLink>
                    </div>
                  </div>
                ),
              )}
            </div>
          </div>
        </section>

        {/* 9. How It Works */}
        <section className="bg-background py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block text-center mb-2">Three steps</span>
            <h2 className="font-serif text-3xl text-ink text-center mb-12">How It Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {howItWorksSteps.map(({ num, icon: Icon, title, photo, photoAlt, description }) => (
                <div
                  key={num}
                  className="hover-lift bg-white rounded-2xl overflow-hidden ring-1 ring-surface flex flex-col"
                >
                  <div className="relative h-44">
                    <Image
                      src={photo}
                      alt={photoAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent" />
                  </div>
                  <div className="p-6 flex flex-col items-center text-center gap-3">
                    <div className="relative">
                      <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center">
                        <Icon size={26} className="text-accent" />
                      </div>
                      <span className="absolute -top-2 -right-2 bg-accent text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                        {num.replace('0', '')}
                      </span>
                    </div>
                    <h3 className="font-semibold text-ink text-lg">{title}</h3>
                    <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 10. Why KejaLens */}
        <section className="bg-surface py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block text-center mb-2">Built to be trusted</span>
            <h2 className="font-serif text-3xl text-ink text-center mb-12">Why KejaLens</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {whyKejaLens.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="hover-lift bg-white rounded-2xl p-6 ring-1 ring-surface flex flex-col gap-3"
                >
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

        {/* 11. Lifestyle / people band */}
        <section className="bg-background py-16 md:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block text-center mb-2">
              Real people, real searches
            </span>
            <h2 className="font-serif text-3xl text-ink text-center mb-4">
              Made for how Kenya searches for homes
            </h2>
            <p className="text-ink-secondary text-sm leading-relaxed text-center max-w-2xl mx-auto mb-10">
              KejaLens is built for the people actually looking — families sizing up a move,
              professionals hunting on their phones, owners listing what they have.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {lifestyleCards.map(({ photo, photoAlt, title, caption }) => (
                <figure
                  key={title}
                  className="hover-lift bg-white rounded-2xl overflow-hidden ring-1 ring-surface flex flex-col"
                >
                  <div className="relative h-56">
                    <Image
                      src={photo}
                      alt={photoAlt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <figcaption className="p-6 flex flex-col gap-2">
                    <h3 className="font-semibold text-ink">{title}</h3>
                    <p className="text-ink-secondary text-sm leading-relaxed">{caption}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 12. Seeker / agent dual CTA band */}
        <section className="relative bg-night text-white py-16 md:py-20 overflow-hidden">
          <div className="grid-overlay absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              {/* Left */}
              <div className="flex flex-col gap-4">
                <span className="section-kicker">For owners</span>
                <h2 className="font-serif text-3xl text-white">List Your Property</h2>
                <p className="text-white/70 text-sm leading-relaxed">
                  Post your property today. Each submission is reviewed by our team before it
                  publishes, then reaches seekers searching your area in KES.
                </p>
                <div>
                  <ButtonLink href="/register" variant="primary" size="md">
                    Get Started — It&apos;s Free
                  </ButtonLink>
                </div>
              </div>
              {/* Right */}
              <div className="flex flex-col gap-4 md:border-l md:border-white/10 md:pl-8">
                <span className="section-kicker">For agents</span>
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

      {/* 13. Footer */}
      <Footer />
    </>
  );
}
