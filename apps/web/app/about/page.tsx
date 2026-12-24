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
    bio: "Irene forges the partnerships and growth strategies that expand KejaLens's reach across Kenya's fast-moving property market.",
  },
  {
    photo: '/team/paul-kamau.webp',
    name: 'Paul Kamau',
    title: 'Property Listings Manager',
    bio: 'Paul ensures every property listing on KejaLens is accurate, complete and up to date for buyers and renters.',
  },
  {
    photo: '/team/janet-musyoka.png',
    name: 'Janet Musyoka',
    title: 'Marketing & Brand Strategist',
    bio: "Janet drives the campaigns and brand stories that bring Kenya's property seekers to the KejaLens platform every day.",
  },
  {
    photo: '/team/benson-mathu.png',
    name: 'Benson Mathu',
    title: 'Property Listings Manager',
    bio: 'Benson works with agents and landlords to keep KejaLens listings current, trustworthy and easy to navigate for all users.',
  },
  {
    photo: '/team/wafula-wekesa.png',
    name: 'Wafula Wekesa',
    title: 'Legal & Compliance Officer',
    bio: 'Wafula keeps every KejaLens transaction legally sound, ensuring the platform fully complies with Kenyan property law at all times.',
  },
  {
    photo: '/team/kemunto-nyaboke.png',
    name: 'Kemunto Nyaboke',
    title: 'Finance & Operations Manager',
    bio: 'Kemunto manages KejaLens finances and day-to-day operations, keeping the business on solid footing so the team can deliver consistently.',
  },
  {
    photo: '/images/people/david-waweru-portrait.png',
    name: 'David Waweru',
    title: 'IT Specialist',
    bio: 'David maintains the technology that powers KejaLens, keeping every search fast, secure and reliable for users across Kenya.',
  },
  {
    photo: '/images/people/charity-wambui-portrait.png',
    name: 'Charity Wambui',
    title: 'Customer Success Associate',
    bio: 'Charity ensures every KejaLens user feels heard and supported, turning first-time visitors into confident and loyal property seekers.',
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
            placeholder="blur"
            blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFklEQVR42mN8//8/AxAAAiABBfkG/gDQAQIDAQAD0wAAAABJRU5ErkJggg=="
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
                    src="/team/elijah-founder.png"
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
