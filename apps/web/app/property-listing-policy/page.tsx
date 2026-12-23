import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Property Listing Policy | KejaLens',
  description: 'Rules and requirements for advertising properties on KejaLens.',
  openGraph: {
    title: 'Property Listing Policy | KejaLens',
    description: 'Rules and requirements for advertising properties on KejaLens.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

export default function PropertyListingPolicyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Property Listing Policy</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. Who May List</h2>
            <p>
              Only the registered owner of a property, or a party with the owner&apos;s written
              authority (such as a licensed estate agent), may advertise that property on KejaLens.
            </p>

            <h2>2. Accuracy Requirements</h2>
            <ul>
              <li>Listing title, description, price, and location must accurately represent the property.</li>
              <li>Photographs must be authentic images of the actual property being advertised.</li>
              <li>Bedroom/bathroom counts, land size, and amenities must be truthful.</li>
              <li>Price must be the actual asking price, not a teaser or conditional figure.</li>
            </ul>

            <h2>3. Prohibited Listings</h2>
            <ul>
              <li>Duplicate listings of the same property (whether identical or slightly varied).</li>
              <li>Listings for properties you do not own or have no authority to advertise.</li>
              <li>Listings with stock photography, AI-generated images, or images from other properties.</li>
              <li>Listings for properties that have already been let, sold, or withdrawn from the market.</li>
            </ul>

            <h2>4. Availability Updates</h2>
            <p>
              Advertisers must update or remove their listing promptly when: a property is let or
              sold; rental terms change materially; the property is no longer available.
            </p>

            <h2>5. No Impersonation</h2>
            <p>
              Advertisers must not misrepresent their identity, claim to be the property owner when
              they are not, or use another person&apos;s name or credentials.
            </p>

            <h2>6. Sanctions</h2>
            <p>
              Violation of this Policy may result in listing removal, account suspension, or
              permanent ban. Serious violations (fraud, false identity) will be referred to the
              relevant Kenyan authorities.
            </p>

            <h2>7. Complaints</h2>
            <p>
              To report a listing you believe violates this Policy, use the &ldquo;Report
              Property&rdquo; button on the listing page, or email{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
