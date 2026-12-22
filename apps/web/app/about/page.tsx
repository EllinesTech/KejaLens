import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { ShieldCheck, MapPin, Users, ExternalLink } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'About Us | KejaLens',
  description: 'KejaLens is Kenya\'s premium property marketplace — designed, built and operated by Ellines Tech, part of Ellines Group.',
};

const values = [
  {
    icon: ShieldCheck,
    title: 'Trust & Transparency',
    description:
      'Every listing on KejaLens goes through a verification process. We show real prices, real locations and real contact details — no bait-and-switch.',
  },
  {
    icon: MapPin,
    title: 'Kenya-First',
    description:
      'KejaLens is built specifically for the Kenyan property market. County-level search, KES pricing and local expertise are core to what we do.',
  },
  {
    icon: Users,
    title: 'Community',
    description:
      'We connect genuine buyers, renters, landlords and agents. Our platform grows with the people who use it.',
  },
];

const builders = [
  {
    initials: 'ET',
    name: 'Ellines Tech',
    role: 'Engineering & Product',
    href: 'https://tech.ellines.co.ke',
    external: true,
    description:
      'The technology arm of Ellines Group. Ellines Tech designs and builds digital products for East Africa. KejaLens is one of their flagship platforms.',
  },
  {
    initials: 'EG',
    name: 'Ellines Group',
    role: 'Strategy & Operations',
    href: 'https://ellines.co.ke',
    external: true,
    description:
      'The parent group behind Ellines Tech and other ventures. Ellines Group drives the strategic direction of KejaLens.',
  },
  {
    initials: 'KL',
    name: 'KejaLens Team',
    role: 'Property, Marketing & Customer Success',
    href: '/contact',
    external: false,
    description:
      'The dedicated team managing listings, partnerships and customer relationships across Kenya.',
  },
];

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative py-28 overflow-hidden">
          <Image
            src="/images/about/hero.jpg"
            alt="Nairobi cityscape at dusk with the city lights coming on"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">See property clearly</span>
            <h1 className="font-serif text-4xl md:text-5xl text-white mb-4">About KejaLens</h1>
            <p className="text-white/80 text-base md:text-lg max-w-2xl mx-auto">
              Kenya&apos;s premium property marketplace — see property clearly.
            </p>
          </div>
        </section>

        {/* Our Story / Mission */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="relative h-72 md:h-96 rounded-2xl overflow-hidden">
                <Image
                  src="/images/people/professional-outdoor.jpg"
                  alt="Black African professional standing outdoors in a modern urban setting"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>
              <div className="flex flex-col gap-5">
                <h2 className="font-serif text-3xl text-ink">Our Story</h2>
                <p className="text-ink-secondary leading-relaxed">
                  KejaLens was created to solve a problem every Kenyan property seeker knows well:
                  searching for a home, land or commercial space means navigating unclear prices,
                  unverified listings and anonymous middlemen. We set out to change that.
                </p>
                <h3 className="font-serif text-2xl text-ink">Our Mission</h3>
                <p className="text-ink-secondary leading-relaxed">
                  KejaLens is Kenya&apos;s premium property marketplace. We bring clarity and trust to
                  property search — verified listings, transparent KES pricing and direct connections
                  with landlords, owners and agents across all 47 counties. Find. Rent. Buy. Invest.
                  See Property Clearly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-12">What We Stand For</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {values.map(({ icon: Icon, title, description }) => (
                <div key={title} className="bg-white rounded-2xl border border-surface p-6 flex flex-col gap-4">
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

        {/* Built by */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto text-center mb-12">
              <h2 className="font-serif text-3xl text-ink mb-4">Who Builds KejaLens</h2>
              <p className="text-ink-secondary leading-relaxed">
                KejaLens is designed and engineered by Ellines Tech, one of the companies under
                Ellines Group, and run day to day by the KejaLens team in Kenya.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {builders.map(({ initials, name, role, href, external, description }) => (
                <a
                  key={name}
                  href={href}
                  target={external ? '_blank' : undefined}
                  rel={external ? 'noopener noreferrer' : undefined}
                  className="group bg-white rounded-2xl border border-surface p-6 flex flex-col gap-4 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center shrink-0 group-hover:bg-primary/20 transition-colors">
                      <span className="font-serif text-xl text-primary font-semibold">{initials}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-ink">{name}</p>
                      <p className="text-xs text-ink-secondary">{role}</p>
                    </div>
                  </div>
                  <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                    {external ? 'Visit website' : 'Contact the team'}
                    <ExternalLink size={14} className={external ? '' : 'hidden'} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
