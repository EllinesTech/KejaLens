import React from 'react';
import Image from 'next/image';
import type { Metadata } from 'next';
import { Search, Eye, MessageCircle } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'How It Works | KejaLens',
  description:
    'Find out how KejaLens helps you search, discover and connect with property owners and agents across Kenya.',
};

const steps = [
  {
    num: '01',
    icon: Search,
    title: 'Search',
    description:
      "Enter a location, property type or keyword. Use our filters to narrow by price, bedrooms and county. KejaLens searches thousands of verified listings across Kenya's 47 counties in real time.",
    image: '/images/people/man-consultant-office.webp',
    imageAlt:
      'Black Kenyan property consultant in a navy office using his phone to search for property',
  },
  {
    num: '02',
    icon: Eye,
    title: 'Discover',
    description:
      "View detailed listing pages with photo galleries, accurate pricing in KES, key specifications and neighbourhood context. Every listing includes the county, locality and verification status so you know what you're looking at.",
    image: '/images/properties/apartment-interior.jpg',
    imageAlt: 'Modern living room interior of a listed Kenyan apartment',
  },
  {
    num: '03',
    icon: MessageCircle,
    title: 'Connect',
    description:
      'Enquire directly through the listing page or chat on WhatsApp. You reach the verified landlord, property owner or agent — no anonymous middlemen, no inflated fees hidden in the process.',
    image: '/images/people/woman-consultant-emerald.webp',
    imageAlt: 'Black African woman property consultant in an emerald office discussing a listing',
  },
];

const faqs = [
  {
    question: 'Is KejaLens free to use?',
    answer:
      'Searching and browsing listings is completely free. Property owners and agents subscribe to list their properties. We will always be transparent about fees.',
  },
  {
    question: 'How does KejaLens verify listings?',
    answer:
      'Our team reviews each listing for accuracy before it is published. We check property details, contact information and documentation where available. Listings that pass display a Verified badge.',
  },
  {
    question: 'Can I list my property on KejaLens?',
    answer:
      'Yes. Create an account, choose the Property Owner or Agent role, and follow the listing steps. Your property will be reviewed before going live.',
  },
  {
    question: 'What counties does KejaLens cover?',
    answer:
      'KejaLens covers all 47 counties of Kenya. Our highest concentration of listings is currently in Nairobi, Mombasa, Kisumu, Nakuru and Kiambu.',
  },
  {
    question: 'What do I do if a listing looks fraudulent?',
    answer:
      'Use the "Report Listing" button on any property page. Our team will investigate and act within 24 hours. Never send money to a landlord before viewing a property in person.',
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="relative py-24 overflow-hidden">
          <Image
            src="/images/how-it-works/process.jpg"
            alt="Professionals working together in a modern office"
            fill
            priority
            className="object-cover"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-night/90 via-black/50 to-night-deep" />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <span className="section-kicker block mb-2">Search · Discover · Connect</span>
            <h1 className="font-serif text-4xl text-white mb-3">How KejaLens Works</h1>
            <p className="text-white/80 text-base max-w-xl mx-auto">
              Three simple steps to find your next home, investment or commercial space.
            </p>
          </div>
        </section>

        {/* Steps */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col gap-20">
            {steps.map(({ num, icon: Icon, title, description, image, imageAlt }, index) => (
              <div
                key={num}
                className={[
                  'grid grid-cols-1 md:grid-cols-2 gap-10 items-center',
                  index % 2 === 1 ? 'md:[direction:rtl]' : '',
                ].join(' ')}
              >
                <div className="[direction:ltr] flex flex-col gap-5">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                      <Icon size={26} className="text-accent" />
                    </div>
                    <span className="text-5xl font-serif text-muted/40 leading-none">{num}</span>
                  </div>
                  <h2 className="font-serif text-3xl text-ink">{title}</h2>
                  <p className="text-ink-secondary leading-relaxed">{description}</p>
                </div>
                <div className="[direction:ltr] relative h-64 md:h-80 rounded-2xl overflow-hidden">
                  <Image
                    src={image}
                    alt={imageAlt}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-3xl text-ink text-center mb-10">
              Frequently Asked Questions
            </h2>
            <div className="flex flex-col divide-y divide-surface">
              {faqs.map(({ question, answer }) => (
                <details key={question} className="group py-5">
                  <summary className="flex items-center justify-between cursor-pointer list-none">
                    <span className="font-medium text-ink">{question}</span>
                    <span className="ml-4 text-ink-secondary group-open:rotate-45 transition-transform duration-200 text-xl leading-none shrink-0">
                      +
                    </span>
                  </summary>
                  <p className="mt-3 text-sm text-ink-secondary leading-relaxed">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
