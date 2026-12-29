import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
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
import { getCanonicalListings, type ListingDetail } from '../lib/listings';
import { SITE_URL } from '../lib/site';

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
  { label: 'Apartments in Westlands', href: '/explore?category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments' },
  { label: 'Land in Kiambu', href: '/explore?category=LAND&county=Kiambu' },
  { label: 'Mansions in Karen', href: '/explore?category=RENTAL&county=Nairobi&subArea=Karen&type=mansions' },
  { label: 'Houses in Nyeri', href: '/explore?category=RENTAL&county=Nyeri&type=houses' },
  { label: 'Holiday Homes in Mombasa', href: '/explore?category=SHORT_STAY&county=Mombasa&type=holiday-homes' },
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

// Featured and latest cards come from the canonical catalogue — the same source
// the category pages use — so homepage cards never drift from real listing data.
const featuredProperties: PropertyCardProps[] = getCanonicalListings().slice(0, 6);

const latestListings: PropertyCardProps[] = ['SALE', 'SHORT_STAY', 'COMMERCIAL']
  .map((category) => getCanonicalListings().find((listing) => listing.category === category))
  .filter((l): l is ListingDetail => l !== undefined);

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

// Development cards also map onto canonical catalogue entries, so their photos
// and price ranges stay in sync with the listing pages they link to.
const premiumDevelopments = getCanonicalListings()
  .filter((listing) => listing.category === 'DEVELOPMENT')
  .map((listing) => ({
    id: listing.id,
    slug: listing.slug,
    name: listing.title,
    location: `${listing.locality}, ${listing.county}`,
    priceRange: listing.priceLabel,
    photo: listing.imageUrl,
    photoAlt: `${listing.title} development in ${listing.locality}, ${listing.county}`,
  }));

const howItWorksSteps = [
  {
    num: '01',
    icon: Search,
    title: 'Search',
    photo: '/images/people/how-it-works-search.png',
    photoAlt: 'KejaLens property search workspace',
    description:
      'Search by location, property type or keyword — county by county, across all 47 counties.',
  },
  {
    num: '02',
    icon: Eye,
    title: 'Discover',
    photo: '/images/people/how-it-works-discover.png',
    photoAlt: 'KejaLens property search showcase',
    description:
      'Open listings with photos, KES pricing and property details, each one reviewed before it was published.',
  },
  {
    num: '03',
    icon: MessageCircle,
    title: 'Connect',
    photo: '/images/people/how-it-works-connect.png',
    photoAlt: 'KejaLens real estate consultation',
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

export const metadata: Metadata = {
  title: 'KejaLens — Kenya Property, Made Clearer',
  description:
    'Find verified homes, land and commercial spaces across all 47 counties in Kenya. Search properties for sale, rent and short stay, priced in KES on KejaLens.',
  alternates: {
    canonical: `${SITE_URL}/`,
  },
  openGraph: {
    title: 'KejaLens — Kenya Property, Made Clearer',
    description:
      'Find verified homes, land and commercial spaces across all 47 counties in Kenya.',
    url: `${SITE_URL}/`,
    siteName: 'KejaLens',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'KejaLens — Kenya Property, Made Clearer',
    description:
      'Find verified homes, land and commercial spaces across all 47 counties in Kenya.',
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'KejaLens',
  url: `${SITE_URL}`,
  logo: `${SITE_URL}/images/logo.png`,
  sameAs: [],
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'KejaLens',
  url: `${SITE_URL}`,
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function HomePage() {
  return (
    <>
      {/* 1. Navbar */}
      <Navbar />

      <main>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
        {/* 2. Hero — full-bleed background, text left ~55%, woman bleeds in from right */}
        <section className="relative w-full overflow-visible" style={{ minHeight: '88vh' }}>
          {/* Background: Nairobi skyline fills the whole hero, slow Ken Burns zoom */}
          <Image
            src="/images/hero/nairobi-skyline.jpg"
            alt="Nairobi skyline with the KICC tower"
            fill
            priority
            className="object-cover object-center hero-bg-zoom"
            sizes="100vw"
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
          />

          {/* Dark green gradient: strong on the left, fades to transparent right on desktop.
              On mobile: covers whole hero for text legibility. */}
          <div className="absolute inset-0 bg-gradient-to-b from-brand-charcoal/80 via-brand-charcoal/65 to-brand-charcoal/50 lg:bg-gradient-to-r lg:from-brand-charcoal/95 lg:from-0% lg:via-brand-charcoal/80 lg:via-45% lg:to-transparent lg:to-75%" />

          {/* Woman cutout — full viewport on mobile (above text), right column on desktop.
              On mobile she sits in the top portion of the hero as an evocative image. */}
          <div
            className="absolute right-12 top-[76px] bottom-auto pointer-events-none select-none hero-girl max-[430px]:z-50 max-[430px]:right-0 max-[430px]:top-[60px]
              /* Mobile: top-anchored flush to right edge; tall enough to show full woman
                 from head down to the search panel */
              h-[62vw] max-h-[340px] w-[45vw] max-w-[210px] max-[430px]:w-[52vw] max-[430px]:max-w-[240px] max-[430px]:h-[75vw] max-[430px]:max-h-[400px]
              /* 360px+: relax back to auto width */
              min-[360px]:w-auto min-[360px]:max-w-none
              /* Tablet sm-md: slightly larger, still right */
              sm:h-[50vw] sm:max-h-[400px]
              /* Desktop lg+: original design — full-height right column */
              lg:h-auto lg:max-h-none lg:top-16 lg:bottom-auto lg:w-[42%]"
            style={{ maxWidth: '580px' }}
            aria-hidden="true"
          >
            <Image
              src="/images/people/smiling-woman-smartphone.png"
              alt=""
              width={1312}
              height={1199}
              priority
              className="h-full w-auto object-contain object-bottom lg:w-full lg:h-auto"
            />
          </div>

          {/* Content column — full width on mobile, left 54% on desktop.
              On mobile pb ensures room for search widget pinned to bottom. */}
          <div
            className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col justify-start min-h-[86svh] lg:min-h-[88vh] pt-[72px] pb-[19rem] lg:pb-40 max-[430px]:pt-[120px] max-[430px]:min-h-[90svh]"
          >
            {/* On mobile this column is wider because the lady is top-anchored at a
                short height; on lg+ it narrows to the left 54% desktop layout.
                At the narrowest breakpoint (320px) we keep the column to 60% so
                the description text does not run behind the woman's image. */}
            <div className="w-[56%] min-[431px]:w-[70%] lg:w-[54%] xl:w-[52%] flex flex-col gap-4 lg:gap-5 max-[430px]:w-[62%]">

              {/* Eyebrow: gold lines + label */}
              <div className="flex items-center gap-3 max-[430px]:flex-col max-[430px]:items-start max-[430px]:gap-1">
                <div className="flex items-center gap-3 max-[430px]:gap-2">
                  <span className="block h-px w-8 bg-brand-gold hero-eyebrow-line max-[430px]:hidden" aria-hidden="true" />
                  <span className="text-brand-gold text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] hero-eyebrow-label max-[430px]:text-[11px] max-[430px]:tracking-[0.12em] max-[430px]:leading-[1.6]">
                    <span className="max-[430px]:block">Kenya Property,</span>
                    <span className="max-[430px]:block min-[431px]:inline"> Made Clearer</span>
                  </span>
                  <span className="block h-px w-8 bg-brand-gold hero-eyebrow-line max-[430px]:hidden" style={{ transformOrigin: 'right center' }} aria-hidden="true" />
                </div>
                <span className="hidden max-[430px]:block h-px w-10 bg-brand-gold mt-0.5" aria-hidden="true" />
              </div>

              {/* Headline with gold underline on "Feels Like Yours".
                  Mobile (≤430px): three clean lines — "Find a Place That" /
                  "Feels Like" / "Yours" — kept inside a narrower left column so
                  the text never runs into the woman on the right. */}
              <h1 className="font-serif text-[20px] min-[431px]:text-3xl sm:text-5xl lg:text-6xl text-white leading-[1.1] max-[430px]:text-[2.4rem] max-[430px]:leading-[1.15] max-[360px]:text-[17px]">
                <span className="block hero-heading-line-1 max-[430px]:whitespace-nowrap">Find a Place That{' '}</span>
                <span className="block hero-heading-line-2 relative inline-block">
                  <span className="relative inline whitespace-nowrap">
                    <span className="max-[430px]:block">Feels Like</span>{' '}
                    <span className="max-[430px]:block">Yours</span>
                    <span
                      className="absolute left-0 -bottom-1.5 w-full h-[3px] rounded-full hero-gold-underline"
                      style={{ background: 'linear-gradient(90deg, #c4913a 0%, #e8b96a 100%)', transformOrigin: 'left center' }}
                      aria-hidden="true"
                    />
                  </span>
                </span>
              </h1>

              {/* Subtitle — always visible; on mobile the narrower content column keeps it from overlapping the lady */}
              <p className="text-white/85 text-sm sm:text-base lg:text-lg max-w-lg leading-relaxed hero-subtitle">
                <span className="max-[430px]:hidden">Explore verified homes, land and commercial spaces across all 47 counties — priced
                in KES, no guesswork.</span>
                <span className="hidden max-[430px]:inline">Explore verified homes, land and commercial spaces across all 47 counties.</span>
              </p>

              {/* Trust badges: icon above label, pipe dividers between */}
              <ul className="flex flex-wrap items-center gap-y-2 lg:gap-y-3 max-[430px]:hidden">
                {heroTrustItems.map(({ label, icon: Icon }, i) => (
                  <React.Fragment key={label}>
                    <li className={`flex flex-col items-center gap-1 px-2 sm:px-4 first:pl-0 hero-badge-${i}`}>
                      <Icon size={18} className="text-brand-gold" aria-hidden="true" />
                      <span className="text-white text-[10px] sm:text-xs font-medium">{label}</span>
                    </li>
                    {i < heroTrustItems.length - 1 && (
                      <span className="hidden sm:block w-px h-8 bg-white/25" aria-hidden="true" />
                    )}
                  </React.Fragment>
                ))}
              </ul>
            </div>
          </div>

          {/* Search bar — pinned to the bottom of the hero, overlaps the section below */}
          <div className="absolute left-0 right-0 z-40 px-4 sm:px-6 lg:px-8 hero-search-widget bottom-0 lg:bottom-[-60px] max-[430px]:pb-[4.75rem]">
            <div className="mx-auto max-w-7xl">
              <HeroSearchWidget />
              {/* Popular searches — visible on mobile too (xs and up) */}
              <div className="flex items-center gap-2 mt-3 pb-1 overflow-x-auto scrollbar-hide -mx-4 px-4 md:flex-wrap md:justify-center md:overflow-visible">
                <span className="bg-black/50 text-white text-xs font-semibold rounded-full px-3 py-1.5 flex items-center gap-1.5 shrink-0 shadow-sm">
                  🔥 <span>Popular:</span>
                </span>
                {popularSearches.map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    className="bg-primary hover:bg-primary-hover text-white text-xs font-medium rounded-full px-3 py-1.5 transition-colors whitespace-nowrap shrink-0 shadow-sm"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. Property Categories — pt accounts for the hero search bar overlapping from above */}
        <section className="bg-background pt-8 md:pt-32 pb-16 md:pb-20">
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
