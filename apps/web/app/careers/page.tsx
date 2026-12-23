import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { TrendingUp, Users, MapPin, Briefcase, ChevronRight } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Careers | KejaLens',
  description:
    "Join the team building Kenya's clearest property marketplace. Explore open roles at KejaLens.",
};

const perks = [
  {
    icon: TrendingUp,
    title: 'Grow With Us',
    description:
      'KejaLens is growing fast across all 47 counties. Your career grows alongside a platform that is reshaping how Kenyans find property.',
  },
  {
    icon: MapPin,
    title: 'Real Impact',
    description:
      'Every listing you verify, every feature you build, and every client you help moves Kenya closer to a transparent property market.',
  },
  {
    icon: Users,
    title: 'Tight-Knit Team',
    description:
      'We are a small, mission-driven team. You will work closely with leadership, own your work, and see the results directly.',
  },
];

const openRoles = [
  {
    title: 'Property Sales Agent',
    department: 'Sales',
    location: 'Nairobi, Kenya',
    type: 'Full-time',
    description:
      'Help buyers and renters find their ideal home through KejaLens. You will build client relationships, conduct property viewings, and close deals with integrity.',
  },
  {
    title: 'Marketing Officer',
    department: 'Marketing',
    location: 'Nairobi, Kenya',
    type: 'Full-time',
    description:
      'Drive brand awareness and lead generation across digital and community channels. Experience in real estate or property marketing is a strong plus.',
  },
  {
    title: 'Property Valuer',
    department: 'Listings & Operations',
    location: 'Nairobi / Remote',
    type: 'Full-time',
    description:
      'Assess and validate property values across our listing portfolio to ensure accurate, trusted pricing for buyers and sellers on the platform.',
  },
  {
    title: 'Customer Success Associate',
    department: 'Customer Success',
    location: 'Nairobi, Kenya',
    type: 'Full-time',
    description:
      'Be the first point of contact for landlords, agents and property seekers. Help them get the most out of KejaLens and resolve issues quickly and warmly.',
  },
];

export default function CareersPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* ── Hero ───────────────────────────────────────────────────────────── */}
        <section className="relative py-28 overflow-hidden">
          <Image
            src="/images/people/kejalens-team-nairobi.png"
            alt="KejaLens team in Nairobi"
            fill
            priority
            className="object-cover object-top"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/55 to-[#14532d]/80" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-3">Join the team</span>
            <h1 className="font-serif text-4xl md:text-5xl text-white mb-4">
              Build the future of Kenyan property
            </h1>
            <p className="text-white/85 text-base md:text-lg max-w-2xl mx-auto">
              We are a small, fast-moving team on a mission to make property search transparent
              and trustworthy for every Kenyan — across all 47 counties.
            </p>
          </div>
        </section>

        {/* ── Why Work With Us ───────────────────────────────────────────────── */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              {/* Image */}
              <div className="relative h-72 md:h-[440px] rounded-2xl overflow-hidden shadow-lg">
                <Image
                  src="/images/people/agent-meeting.jpg"
                  alt="KejaLens agents in a team meeting"
                  fill
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </div>

              {/* Copy */}
              <div className="flex flex-col gap-8">
                <div className="flex flex-col gap-3">
                  <span className="section-kicker">Why KejaLens</span>
                  <h2 className="font-serif text-3xl text-ink">A place where your work matters</h2>
                  <p className="text-ink-secondary leading-relaxed">
                    At KejaLens we believe that good work shows up in real outcomes — a family
                    finding their first home, a landlord listing with confidence, an agent closing
                    a deal they can be proud of. We hire people who care about that.
                  </p>
                </div>

                <div className="flex flex-col gap-6">
                  {perks.map(({ icon: Icon, title, description }) => (
                    <div key={title} className="flex gap-4 items-start">
                      <div className="w-11 h-11 rounded-xl bg-[#14532d]/10 flex items-center justify-center shrink-0">
                        <Icon size={20} className="text-[#14532d]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-ink mb-1">{title}</h3>
                        <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Leadership ─────────────────────────────────────────────────────── */}
        <section className="bg-surface py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-14">
              <span className="section-kicker block mb-2">The people you will work with</span>
              <h2 className="font-serif text-3xl text-ink">Meet the leadership</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
              {/* ── Elijah — Director & Founder ── */}
              <div className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col">
                <div className="relative w-full" style={{ height: '460px' }}>
                  <Image
                    src="/images/people/founder2-portrait.webp"
                    alt="Elijah Mwangi M., Director & Founder of KejaLens"
                    fill
                    className="object-cover object-top"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <span className="inline-block bg-[#14532d] text-white text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                      Director &amp; Founder
                    </span>
                    <h3 className="font-serif text-2xl text-white leading-snug">
                      Elijah Mwangi M.
                    </h3>
                  </div>
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1">
                  <p className="text-ink-secondary leading-relaxed">
                    Elijah founded KejaLens to solve a problem every Kenyan property seeker knows
                    well — unclear prices, unverified listings and anonymous middlemen. With a
                    vision for radical transparency, he built a platform that connects genuine
                    buyers, renters, landlords and agents with real, verified information.
                  </p>
                  <p className="text-ink-secondary leading-relaxed">
                    He sets the company&apos;s direction and leads the team through every growth
                    milestone — from Nairobi to all 47 counties.
                  </p>
                </div>
              </div>

              {/* ── Irene — Head of Sales & Marketing ── */}
              <div className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-shadow duration-300 flex flex-col">
                <div className="relative w-full" style={{ height: '460px' }}>
                  <Image
                    src="/images/people/irene-portrait.webp"
                    alt="Irene W. Wachira, Head of Sales & Marketing at KejaLens"
                    fill
                    className="object-cover object-top"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-6">
                    <span className="inline-block bg-[#14532d] text-white text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full mb-3">
                      Head of Sales &amp; Marketing
                    </span>
                    <h3 className="font-serif text-2xl text-white leading-snug">
                      Irene W. Wachira
                    </h3>
                  </div>
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1">
                  <p className="text-ink-secondary leading-relaxed">
                    Irene leads commercial growth at KejaLens, building the brand and driving
                    property sales across Kenya with warmth and sharp market instincts. She
                    understands what buyers and landlords need and shapes every client interaction
                    around that insight.
                  </p>
                  <p className="text-ink-secondary leading-relaxed">
                    Her work connects the platform&apos;s promise of transparency to the real
                    conversations that close deals and build long-term trust.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Open Roles ─────────────────────────────────────────────────────── */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <span className="section-kicker block mb-2">We are hiring</span>
              <h2 className="font-serif text-3xl text-ink">Open roles</h2>
              <p className="text-ink-secondary mt-3 max-w-xl mx-auto text-sm">
                Don&apos;t see a role that fits? Send us your profile anyway — we keep strong
                candidates on file for future openings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {openRoles.map(({ title, department, location, type, description }) => (
                <div
                  key={title}
                  className="bg-white rounded-2xl border border-surface p-6 flex flex-col gap-3 hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-ink text-lg">{title}</h3>
                      <p className="text-xs text-[#14532d] font-medium mt-0.5">{department}</p>
                    </div>
                    <div className="shrink-0 flex items-center gap-1 bg-[#14532d]/10 text-[#14532d] text-xs font-medium px-2.5 py-1 rounded-full">
                      <Briefcase size={12} />
                      {type}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-ink-secondary text-xs">
                    <MapPin size={12} />
                    {location}
                  </div>

                  <p className="text-ink-secondary text-sm leading-relaxed">{description}</p>

                  <div className="mt-auto pt-2">
                    <a
                      href="/contact"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#14532d] hover:underline"
                    >
                      Apply now <ChevronRight size={14} />
                    </a>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-10">
              <ButtonLink href="/contact" variant="primary" size="md">
                Send us your profile
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* ── CTA ────────────────────────────────────────────────────────────── */}
        <section className="relative py-20 overflow-hidden">
          <Image
            src="/images/people/man-advisor-courtyard.webp"
            alt="KejaLens advisor outdoors"
            fill
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#14532d]/90 to-black/70" />
          <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-serif text-3xl md:text-4xl text-white mb-4">
              Ready to shape Kenya&apos;s property future?
            </h2>
            <p className="text-white/80 text-base mb-8 max-w-xl mx-auto">
              Whether you are a seasoned professional or just starting out, we want to hear from
              you. Reach out and let&apos;s talk.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <ButtonLink href="/contact" variant="primary" size="lg">
                Get in Touch
              </ButtonLink>
              <ButtonLink href="/about" variant="secondary" size="lg">
                About KejaLens
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
