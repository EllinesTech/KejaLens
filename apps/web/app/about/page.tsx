import React from 'react';
import type { Metadata } from 'next';
import { ShieldCheck, MapPin, Users } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'About Us | KejaLens',
  description: 'Learn about KejaLens — Kenya\'s premium property marketplace built by Ellines Tech.',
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

const team = [
  { initials: 'ET', name: 'Ellines Tech', role: 'Engineering & Product', href: 'https://tech.ellines.co.ke' },
  { initials: 'EG', name: 'Ellines Group', role: 'Strategy & Operations', href: 'https://ellines.co.ke' },
  { initials: 'KL', name: 'KejaLens Team', role: 'Property & Marketing', href: '/contact' },
];

export default function AboutPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-ink mb-4">About KejaLens</h1>
            <p className="text-ink-secondary text-base max-w-2xl mx-auto">
              KejaLens is a premium Kenyan property marketplace designed to make finding, renting and
              buying property in Kenya clearer, safer and faster.
            </p>
          </div>
        </section>

        {/* Mission */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-serif text-3xl text-ink mb-6">Our Mission</h2>
              <p className="text-ink-secondary leading-relaxed">
                Property in Kenya is one of the most significant financial decisions a person can make.
                We built KejaLens to bring clarity and trust to that process — a platform where verified
                listings, transparent pricing and direct connections with landlords, owners and agents
                make the journey straightforward. Find. Rent. Buy. Invest. See Property Clearly.
              </p>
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

        {/* Team */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-12">The Team</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 max-w-3xl mx-auto">
              {team.map(({ initials, name, role, href }) => (
                <a key={name} href={href} target={href.startsWith('http') ? '_blank' : undefined} rel={href.startsWith('http') ? 'noopener noreferrer' : undefined} className="flex flex-col items-center gap-3 text-center group">
                  <div className="w-20 h-20 rounded-full bg-surface flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                    <span className="font-serif text-2xl text-ink-secondary">{initials}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-ink text-sm group-hover:text-primary transition-colors">{name}</p>
                    <p className="text-xs text-ink-secondary">{role}</p>
                  </div>
                </a>
              ))}
            </div>
            <p className="mt-8 text-center text-xs text-muted italic">
              Team profiles are illustrative — updated at launch.
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
