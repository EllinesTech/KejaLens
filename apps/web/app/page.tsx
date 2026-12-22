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
} from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { Footer } from '../components/layout/Footer';
import { SearchBar } from '../components/property/SearchBar';
import { PropertyGrid } from '../components/property/PropertyGrid';
import { ButtonLink } from '../components/ui/Button';
import type { PropertyCardProps } from '../components/property/PropertyCard';
import { COUNTY_NAMES } from '../lib/counties';

// ─── Data ────────────────────────────────────────────────────────────────────

const categoryQuickLinks = [
  { label: 'Houses for Rent', href: '/rent',       icon: Home },
  { label: 'For Sale',        href: '/buy',        icon: Key },
  { label: 'Land',            href: '/land',       icon: Trees },
  { label: 'Commercial',      href: '/commercial', icon: Building },
  { label: 'Short Stay',      href: '/short-stay', icon: Hotel },
  { label: 'Developments',    href: '/developments', icon: Layers },
];

// Hero trust row: each claim maps to behaviour that exists in the product today —
// listings move PENDING_REVIEW → PUBLISHED after review, prices render in KES,
// search covers all 47 counties, and listing pages link straight to WhatsApp/email.
const heroTrustItems = [
  { label: 'Listings reviewed before publish', icon: ShieldCheck },
  { label: 'Prices shown in KES',              icon: BadgeCheck },
  { label: 'Search across all 47 counties',   icon: MapPin },
  { label: 'Contact listers on WhatsApp or email', icon: MessageCircle },
];

const statsItems = [
  { label: '10,000+ Properties', icon: Building2 },
  { label: '47 Counties',        icon: MapPin },
  { label: 'Listings Reviewed Before Publish', icon: ShieldCheck },
  { label: 'Trusted by Kenyans', icon: Users },
];

const propertyCategories = [
  {
    label: 'Houses for Rent',
    href: '/rent',
    icon: Home,
    photo: '/images/properties/townhouse.jpg',
    photoAlt: 'Modern apartment blocks in Nairobi standing in for rental homes',
  },
  {
    label: 'For Sale',
    href: '/buy',
    icon: Key,
    photo: '/images/properties/villa.jpg',
    photoAlt: 'Luxury family house exterior representing homes listed for sale',
  },
  {
    label: 'Land',
    href: '/land',
    icon: Trees,
    photo: '/images/properties/land-plot.jpg',
    photoAlt: 'Open, cleared land parcel ready for development in Kenya',
  },
  {
    label: 'Commercial',
    href: '/commercial',
    icon: Building,
    photo: '/images/properties/retail.jpg',
    photoAlt: 'Retail storefront interior representing commercial spaces',
  },
  {
    label: 'Short Stay',
    href: '/short-stay',
    icon: Hotel,
    photo: '/images/properties/short-stay.jpg',
    photoAlt: 'Coastal street scene in Mombasa for short-stay accommodation',
  },
  {
    label: 'Developments',
    href: '/developments',
    icon: Layers,
    photo: '/images/properties/development.jpg',
    photoAlt: 'Construction workers on a scaffold at a Nairobi development site',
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
    photo: '/images/hero/nairobi-skyline.jpg',
    photoAlt: 'Nairobi skyline with the KICC tower',
  },
  {
    name: 'Mombasa',
    count: '1,800+',
    photo: '/images/properties/mombasa.jpg',
    photoAlt: 'Mombasa city centre street scene',
  },
  {
    name: 'Kisumu',
    count: '620+',
    photo: '/images/properties/lakeside.jpg',
    photoAlt: 'Pelicans gathered on the shore of a Kenyan lake',
  },
  {
    name: 'Nakuru',
    count: '480+',
    photo: '/images/properties/nakuru.jpg',
    photoAlt: 'Flamingos on a Rift Valley lake in Kenya',
  },
  {
    name: 'Karen',
    count: '310+',
    photo: '/images/properties/house-exterior.jpg',
    photoAlt: 'Residential house exterior in a leafy Nairobi suburb',
  },
  {
    name: 'Westlands',
    count: '540+',
    photo: '/images/properties/modern-house.jpg',
    photoAlt: 'Modern minimalist house exterior in Westlands',
  },
  {
    name: 'Kilimani',
    count: '390+',
    photo: '/images/properties/studio.jpg',
    photoAlt: 'Sunlit studio apartment living room in Kilimani',
  },
  {
    name: 'Thika',
    count: '260+',
    photo: '/images/properties/land-field.jpg',
    photoAlt: 'Aerial view of farmland fields near Thika',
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
    photoAlt: 'Luxury house exterior representing The Ridgeview Residences development',
  },
  {
    id: 'dev-2',
    slug: 'azure-ocean-nyali',
    name: 'Azure Ocean Suites',
    location: 'Nyali, Mombasa',
    priceRange: 'KES 8M – 22M',
    photo: '/images/properties/development.jpg',
    photoAlt: 'Construction scaffold at a Nairobi site representing Azure Ocean Suites',
  },
];

const howItWorksSteps = [
  {
    num: '01',
    icon: Search,
    title: 'Search',
    photo: '/images/people/professional-keys.jpg',
    photoAlt: 'Young Kenyan man searching for homes on his smartphone in a city park',
    description:
      'Search by location, property type or keyword — county by county, across all 47 counties.',
  },
  {
    num: '02',
    icon: Eye,
    title: 'Discover',
    photo: '/images/properties/apartment-interior.jpg',
    photoAlt: 'Modern living room interior of a listed apartment',
    description:
      'Open listings with photos, KES pricing and property details, each one reviewed before it was published.',
  },
  {
    num: '03',
    icon: MessageCircle,
    title: 'Connect',
    photo: '/images/people/agent-meeting.jpg',
    photoAlt: 'Black property agent holding a For Sale sign while meeting a client outside a building',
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
    photo: '/images/people/woman-phone-city.jpg',
    photoAlt: 'Black African woman smiling while browsing her phone outdoors in the city',
    title: 'Search on the move',
    caption: 'Browse rentals, land and commercial spaces from your phone, wherever in Kenya you are.',
  },
  {
    photo: '/images/people/family-home.jpg',
    photoAlt: 'Black African family spending time together at home',
    title: 'Room for the whole family',
    caption: 'Family homes, apartments and plots sized for real households and real budgets.',
  },
  {
    photo: '/images/people/homeowner-apartment.jpg',
    photoAlt: 'Smiling Black African woman standing in her apartment',
    title: 'Move in on your terms',
    caption: 'Compare short-stay and long-term options, then talk directly to the person who listed it.',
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
        <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 py-24 overflow-hidden">
          {/* Background image */}
          <Image
            src="/images/hero/nairobi-skyline.jpg"
            alt="Nairobi skyline with the KICC tower rising over the city"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          {/* Layered ink-to-emerald gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          {/* Subtle tech grid layer */}
          <div className="grid-overlay absolute inset-0 opacity-60" aria-hidden="true" />

          {/* Content */}
          <div className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center gap-6 motion-rise">
            <span className="section-kicker">Kenya Property, Made Clearer</span>
            <h1 className="font-serif text-4xl md:text-6xl text-white leading-tight">
              Find a Place That Feels Like Yours
            </h1>
            <p className="text-white/80 text-base md:text-lg max-w-xl">
              Homes, rentals, land and commercial spaces across Kenya — listings reviewed before
              they publish, priced in KES.
            </p>

            {/* Search bar on a glass panel */}
            <div className="glass-card w-full max-w-2xl p-3 sm:p-4">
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

            {/* Trust row grounded in real product behaviour */}
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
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
        </section>

        {/* 3. Stats band */}
        <section className="relative bg-night text-white py-10 overflow-hidden">
          <div className="grid-overlay absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
              {statsItems.map(({ label, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-2">
                  <Icon size={28} className="text-accent-light opacity-90" />
                  <span className="text-sm sm:text-base font-semibold">{label}</span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-center text-xs text-white/50">
              Figures illustrative — updated at launch.
            </p>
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
          <div className="glow-accent absolute -top-24 right-0 w-[32rem] h-[32rem]" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <span className="section-kicker block mb-2">Off-plan and new builds</span>
            <h2 className="font-serif text-3xl text-white mb-8">Premium Developments</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {premiumDevelopments.map(({ id, slug, name, location, priceRange, photo, photoAlt }) => (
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
              ))}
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
            <span className="section-kicker block text-center mb-2">Real people, real searches</span>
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
