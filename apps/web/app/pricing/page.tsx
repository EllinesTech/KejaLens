import React from 'react';
import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Pricing | KejaLens',
  description:
    'Transparent, tiered pricing for property owners, agents, marketers and developers on KejaLens.',
};

interface PricingPlan {
  id: string;
  name: string;
  audience: string;
  price: string;
  period: string;
  highlight?: boolean;
  features: string[];
  cta: string;
  ctaHref: string;
}

const plans: PricingPlan[] = [
  {
    id: 'tenant',
    name: 'Searcher',
    audience: 'Tenants & Buyers',
    price: 'Free',
    period: 'forever',
    features: [
      'Full property search across all categories',
      'Save and shortlist properties',
      'Direct contact with owners / agents',
      'WhatsApp enquiry on any listing',
      'Listing alerts for saved searches',
    ],
    cta: 'Create free account',
    ctaHref: '/register',
  },
  {
    id: 'rental',
    name: 'Rental Owner',
    audience: 'Bedsitters, Rooms, 1–3 Bed Apartments',
    price: 'KES 500',
    period: 'per month',
    features: [
      'Up to 3 active rental listings',
      'Verified owner badge',
      'Enquiry inbox & WhatsApp leads',
      'Listing analytics (views, contacts)',
      'Monthly renewal reminders',
    ],
    cta: 'Get started',
    ctaHref: '/register',
  },
  {
    id: 'sale',
    name: 'Sale Owner',
    audience: 'Bungalows, Villas, Maisonettes & Houses for Sale',
    price: 'KES 2,000',
    period: 'per listing',
    highlight: true,
    features: [
      'Single listing, live until sold',
      'Full photo gallery (up to 20 photos)',
      'Verified owner badge',
      'Featured placement for 30 days',
      'Dedicated account manager',
      'Buyer enquiries & WhatsApp leads',
    ],
    cta: 'List your property',
    ctaHref: '/register',
  },
  {
    id: 'bnb',
    name: 'BnB / Short Stay Owner',
    audience: 'Furnished Units, Cottages & Serviced Apartments',
    price: 'KES 1,000',
    period: 'per month',
    features: [
      'Up to 5 short-stay listings',
      'Nightly & weekly pricing display',
      'Verified owner badge',
      'Calendar availability indicator',
      'WhatsApp booking requests',
    ],
    cta: 'Get started',
    ctaHref: '/register',
  },
  {
    id: 'land',
    name: 'Land Owner',
    audience: 'Agricultural, Residential & Commercial Land',
    price: 'KES 1,500',
    period: 'per listing',
    features: [
      'Single listing, live for 90 days',
      'Acreage & title deed status display',
      'Verified owner badge',
      'Buyer enquiries & WhatsApp leads',
      'Renewal at 50% off',
    ],
    cta: 'List your land',
    ctaHref: '/register',
  },
  {
    id: 'commercial',
    name: 'Commercial Owner',
    audience: 'Offices, Retail, Warehouses & Industrial',
    price: 'KES 2,500',
    period: 'per month',
    features: [
      'Up to 5 commercial listings',
      'Floor plan & sq ft display',
      'Verified owner badge',
      'Featured placement for 14 days',
      'Tenant enquiries & WhatsApp leads',
    ],
    cta: 'Get started',
    ctaHref: '/register',
  },
  {
    id: 'agent',
    name: 'Agent',
    audience: 'Registered Property Agents',
    price: 'KES 3,000',
    period: 'per month',
    features: [
      'Up to 20 active listings (all categories)',
      'Agent profile page & badge',
      'Lead inbox with client history',
      'Multi-owner listing management',
      'Listing analytics dashboard',
      'Priority listing placement',
    ],
    cta: 'Join as an agent',
    ctaHref: '/register',
  },
  {
    id: 'developer',
    name: 'Developer',
    audience: 'Property Developers & Companies',
    price: 'KES 10,000',
    period: 'per month',
    features: [
      'Unlimited development listings',
      'Dedicated development showcase page',
      'Off-plan reservation leads',
      'Company profile with branding',
      'Bulk photo & floor plan uploads',
      'Premium featured placement',
      'Dedicated account manager',
    ],
    cta: 'Contact us',
    ctaHref: '/contact',
  },
  {
    id: 'marketer',
    name: 'Marketer',
    audience: 'Property Marketers & Referrers',
    price: 'Free',
    period: 'commission-based',
    features: [
      'Free account — no monthly fee',
      'Unique referral link for all listings',
      'Commission on successful rentals & sales',
      'Referral dashboard & payment tracking',
      'Access to all property categories',
    ],
    cta: 'Join as a marketer',
    ctaHref: '/register',
  },
];

function PlanCard({ plan }: { plan: PricingPlan }) {
  return (
    <div
      className={[
        'relative flex flex-col rounded-2xl border p-6 gap-5',
        plan.highlight
          ? 'border-primary bg-primary text-white shadow-lg'
          : 'border-surface bg-white shadow-sm',
      ].join(' ')}
    >
      {plan.highlight && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-white text-xs font-semibold px-3 py-1 rounded-full whitespace-nowrap">
          Most Popular
        </span>
      )}
      <div>
        <h3
          className={[
            'font-serif text-xl',
            plan.highlight ? 'text-white' : 'text-ink',
          ].join(' ')}
        >
          {plan.name}
        </h3>
        <p
          className={[
            'text-xs mt-1',
            plan.highlight ? 'text-white/70' : 'text-ink-secondary',
          ].join(' ')}
        >
          {plan.audience}
        </p>
      </div>
      <div>
        <span
          className={[
            'text-3xl font-bold',
            plan.highlight ? 'text-white' : 'text-ink',
          ].join(' ')}
        >
          {plan.price}
        </span>
        <span
          className={[
            'text-sm ml-1',
            plan.highlight ? 'text-white/70' : 'text-ink-secondary',
          ].join(' ')}
        >
          {plan.period}
        </span>
      </div>
      <ul className="flex flex-col gap-2.5 flex-1">
        {plan.features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm">
            <Check
              size={15}
              className={[
                'shrink-0 mt-0.5',
                plan.highlight ? 'text-white/80' : 'text-success',
              ].join(' ')}
            />
            <span className={plan.highlight ? 'text-white/90' : 'text-ink-secondary'}>{f}</span>
          </li>
        ))}
      </ul>
      <ButtonLink
        href={plan.ctaHref}
        variant={plan.highlight ? 'secondary' : 'primary'}
        size="md"
        className={
          plan.highlight
            ? 'border-white text-white hover:bg-white/10 w-full justify-center'
            : 'w-full justify-center'
        }
      >
        {plan.cta}
      </ButtonLink>
    </div>
  );
}

export default function PricingPage() {
  return (
    <>
      <Navbar />
      <main>
        {/* Hero */}
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-4xl text-ink mb-3">Simple, Transparent Pricing</h1>
            <p className="text-ink-secondary text-base max-w-2xl mx-auto">
              Every account type pays a fair rate based on what they list. No hidden fees, no
              surprises. Searching is always free.
            </p>
          </div>
        </section>

        {/* Plans */}
        <section className="bg-background py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} />
              ))}
            </div>
          </div>
        </section>

        {/* FAQ note */}
        <section className="bg-surface py-12">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="font-serif text-2xl text-ink mb-4">Questions about pricing?</h2>
            <p className="text-ink-secondary text-sm mb-6">
              All prices are in Kenyan Shillings (KES) and are paid via M-Pesa or card. Need a
              custom plan for a large portfolio?{' '}
              <a href="/contact" className="text-primary hover:underline">
                Contact us
              </a>
              .
            </p>
            <ButtonLink href="/register" variant="primary" size="md">
              Get Started Today
            </ButtonLink>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
