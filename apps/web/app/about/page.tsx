import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { ShieldCheck, Eye, MapPin } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'About Us | KejaLens',
  description:
    "KejaLens is Kenya's most transparent property platform — verified listings across all 47 counties.",
};

const values = [
  {
    icon: ShieldCheck,
    title: 'Trust',
    description:
      'Every listing goes through a verification process. We show real prices, real locations and real contact details — no bait-and-switch.',
  },
  {
    icon: Eye,
    title: 'Transparency',
    description:
      'No hidden fees, no anonymous middlemen. Buyers, renters and sellers see exactly what they are getting before they commit.',
  },
  {
    icon: MapPin,
    title: 'Kenya-Wide Coverage',
    description:
      'From Nairobi to Kisumu, Mombasa to Eldoret — KejaLens covers verified property across all 47 counties.',
  },
];

const teamMembers = [
  {
    photo: '/team/irene-wachira.png',
    name: 'Irene W. Wachira',
    title: 'Business Development Manager',
    bio: 'Irene leads business development at KejaLens, forging partnerships and opening new growth opportunities across Kenya\'s property market. She combines deep market insight with a talent for building lasting relationships, ensuring every client and partner gets the value they need.',
  },
  {
    photo: '/team/paul-kamau.webp',
    name: 'Paul Kamau',
    title: 'Property Listings Manager',
    bio: 'Paul oversees the accuracy and quality of every property listing on KejaLens, ensuring buyers and renters always have reliable, up-to-date information. He works closely with agents and landlords to curate a database that reflects the real Kenyan market.',
  },
  {
    photo: '/team/janet-musyoka.png',
    name: 'Janet Musyoka',
    title: 'Marketing & Brand Strategist',
    bio: 'Janet shapes the KejaLens brand and drives the marketing campaigns that bring Kenya\'s property seekers to the platform. She blends creative storytelling with data-driven strategy to grow our audience and build lasting trust in the KejaLens name.',
  },
  {
    photo: '/team/benson-mathu.png',
    name: 'Benson Mathu',
    title: 'Property Listings Manager',
    bio: 'Benson ensures every listing on KejaLens is accurate, complete and easy to navigate for buyers and renters alike. He partners with landlords, agents and developers to keep the platform\'s property database current and trustworthy.',
  },
  {
    photo: '/team/wafula-wekesa.png',
    name: 'Wafula Wekesa',
    title: 'Legal & Compliance Officer',
    bio: 'Wafula ensures KejaLens operates within all applicable legal frameworks, overseeing property contracts and safeguarding both buyers and sellers throughout every transaction. He works closely with regulatory bodies to keep the platform fully compliant with Kenyan property law, so our users can transact with complete confidence.',
  },
  {
    photo: '/team/kemunto-nyaboke.png',
    name: 'Kemunto Nyaboke',
    title: 'Finance & Operations Manager',
    bio: 'Kemunto manages KejaLens finances, budgets and payment processes, keeping the business on a sound financial footing. She also oversees the smooth running of day-to-day operations, coordinating across teams to maintain the high standards our users and partners rely on.',
  },
  {
    photo: '/images/people/david-waweru-portrait.png',
    name: 'David Waweru',
    title: 'IT Specialist',
    bio: 'David keeps KejaLens running smoothly behind the scenes, looking after the platform so every search stays fast, reliable and secure.',
  },
  {
    photo: '/images/people/charity-wambui-portrait.png',
    name: 'Charity Wambui',
    title: 'Customer Success Associate',
    bio: 'Charity leads our customer care team, making sure every KejaLens visitor feels heard, helped and welcome from the very first hello.',
  },
];

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* ── Hero ───────────────────────────────────────────────────────────── */}
        <section className="relative py-28 overflow-hidden">
          <Image
            src="/images/about/team-office.webp"
            alt="KejaLens team in a modern Nairobi office"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/50 to-[#14532d]/80" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-3">See property clearly</span>
            <h1 className="font-serif text-4xl md:text-5xl text-white mb-4">About KejaLens</h1>
            <p className="text-white/85 text-base md:text-lg max-w-2xl mx-auto">
              Kenya&apos;s most transparent property platform
            </p>
          </div>
        </section>

        {/* ── Our Story ──────────────────────────────────────────────────────── */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Founder image with caption below */}
              <div className="flex flex-col gap-4">
                <div className="relative h-80 md:h-[480px] rounded-2xl overflow-hidden shadow-lg">
                  <Image
                    src="/images/people/elijah-portrait.png"
                    alt="Elijah Mwangi M., Director & Founder of KejaLens"
                    fill
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-ink">Elijah Mwangi M.</p>
                  <p className="text-sm text-[#14532d] font-medium mt-0.5">Director &amp; Founder</p>
                </div>
              </div>

              {/* Story copy */}
              <div className="flex flex-col gap-5">
                <span className="section-kicker">Our story</span>
                <h2 className="font-serif text-3xl text-ink">Built for Kenyan property seekers</h2>
                <p className="text-ink-secondary leading-relaxed">
                  KejaLens was founded by <strong className="text-ink">Elijah Mwangi M.</strong> to
                  solve a problem every Kenyan property seeker knows well: searching for a home,
                  land or commercial space means navigating unclear prices, unverified listings and
                  anonymous middlemen. He set out to change that.
                </p>
                <p className="text-ink-secondary leading-relaxed">
                  Launched by Ellines Tech, part of Ellines Group, KejaLens connects genuine buyers,
                  renters, landlords and agents with real, verified information. KES pricing. Direct
                  contacts. County-level search across all 47 counties.
                </p>
                <p className="text-ink-secondary leading-relaxed">
                  Our mission is simple: bring clarity and trust to property search in Kenya — so
                  you can find, rent, buy and invest with confidence.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Values ─────────────────────────────────────────────────────────── */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="section-kicker block mb-2">What we stand for</span>
              <h2 className="font-serif text-3xl text-ink">Our values</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {values.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="bg-white rounded-2xl border border-surface p-6 flex flex-col gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#14532d]/10 flex items-center justify-center">
                    <Icon size={22} className="text-[#14532d]" />
                  </div>
                  <h3 className="font-semibold text-ink">{title}</h3>
                  <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
        {/* ── Meet Our Team ─────────────────────────────────────────────────── */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="section-kicker block mb-2">The people behind it</span>
              <h2 className="font-serif text-3xl text-ink">Meet Our Team</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {teamMembers.map(({ photo, name, title: memberTitle, bio }) => (
                <div key={name} className="flex flex-col items-center text-center gap-4">
                  <div className="relative w-40 h-40 rounded-2xl overflow-hidden shadow-md">
                    <Image src={photo} alt={name} fill className="object-cover" sizes="160px" />
                  </div>
                  <div className="p-6 flex flex-col gap-2 flex-1 border-t-4 border-accent/60">
                    <h3 className="font-semibold text-ink text-lg">{name}</h3>
                    <p className="text-sm text-[#14532d] font-medium">{memberTitle}</p>
                    <p className="text-ink-secondary text-sm leading-relaxed mt-1">{bio}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
