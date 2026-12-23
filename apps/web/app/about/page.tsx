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
              {/* Founder image */}
              <div className="relative h-80 md:h-[480px] rounded-2xl overflow-hidden shadow-lg">
                <Image
                  src="/images/about/founder.webp"
                  alt="Elijah Mwangi M., Director & Founder of KejaLens"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-6 py-5">
                  <p className="font-serif text-lg text-white leading-snug">Elijah Mwangi M.</p>
                  <p className="text-white/75 text-sm mt-0.5">Director &amp; Founder</p>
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
      </main>
      <Footer />
    </>
  );
}
