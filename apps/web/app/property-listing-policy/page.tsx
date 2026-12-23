import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO, BUSINESS_NAME, REGISTERED_ADDRESS, PO_BOX } from '../../lib/company-info';

export function generateMetadata(): Metadata {
  return {
    title: 'Property Listing Policy | KejaLens',
    description:
      'Rules and requirements for advertising properties on KejaLens. Covers who may advertise, accuracy standards, prohibited listings, and consequences of violations.',
    openGraph: {
      title: 'Property Listing Policy | KejaLens',
      description:
        'Who may advertise on KejaLens, what accuracy is required, and what happens when listings violate policy.',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'who-may-list', label: '1. Who May Advertise' },
  { id: 'verification', label: '2. Verification Before Publishing' },
  { id: 'accuracy', label: '3. Accuracy Requirements' },
  { id: 'photos', label: '4. Photo Requirements' },
  { id: 'price', label: '5. Price Accuracy' },
  { id: 'availability', label: '6. Availability Updates' },
  { id: 'contact-details', label: '7. Contact Details' },
  { id: 'prohibited', label: '8. Prohibited Listings' },
  { id: 'sanctions', label: '9. Consequences of Violations' },
  { id: 'report', label: '10. How to Report a Listing' },
  { id: 'complaints', label: '11. Complaints and Escalation' },
  { id: 'contact', label: '12. Contact' },
];

const otherLegalPages = [
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Property Verification Policy', href: '/property-verification-policy' },
  { label: 'Subscription & Refund Policy', href: '/subscription-and-refund-policy' },
];

export default function PropertyListingPolicyPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#faf7f2]">
        {/* Hero banner */}
        <div
          className="w-full py-16 px-4"
          style={{
            background: 'linear-gradient(135deg, #0f3522 0%, #1B5E3B 60%, #2d7a56 100%)',
          }}
        >
          <div className="mx-auto max-w-4xl">
            <p className="text-emerald-300 text-sm font-medium tracking-widest uppercase mb-3">
              Legal
            </p>
            <h1 className="text-white text-4xl sm:text-5xl font-bold mb-4">
              Property Listing Policy
            </h1>
            <div className="flex flex-wrap gap-4 text-emerald-200 text-sm">
              <span>Effective: {EFFECTIVE_DATE}</span>
              <span className="hidden sm:inline">·</span>
              <span>Last updated: {LAST_UPDATED}</span>
              <span className="hidden sm:inline">·</span>
              <span>Version {VERSION}</span>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
          {/* Key Points box */}
          <div className="mb-10 rounded-xl border border-emerald-200 bg-emerald-50 p-6">
            <h2 className="text-[#1B5E3B] font-bold text-lg mb-3">Key Points Summary</h2>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Only the registered property owner or a party with written authority from the
                  owner may advertise a property on KejaLens.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  All listing information — title, price, photos, location, specifications — must
                  accurately represent the property being advertised.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Photos must be real photos of the actual property. Stock images, AI-generated
                  imagery, and photos from other properties are prohibited.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Update or remove your listing promptly when a property is let, sold, or no longer
                  available.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Duplicate listings, fraudulent listings, and impersonation are prohibited and may
                  be referred to Kenyan authorities.
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-12">
            {/* Sidebar TOC */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-xl border border-gray-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#1B5E3B] mb-4">
                  Contents
                </p>
                <nav>
                  <ul className="space-y-1">
                    {TOC.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="block text-xs text-gray-600 hover:text-[#1B5E3B] py-1 leading-snug transition-colors"
                        >
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </div>
            </aside>

            {/* Content */}
            <article className="space-y-10 text-gray-800 text-sm leading-relaxed">
              {/* Mobile TOC */}
              <div className="lg:hidden mb-8 rounded-xl border border-gray-200 bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-[#1B5E3B] mb-3">
                  Contents
                </p>
                <ul className="space-y-1 columns-2 gap-4">
                  {TOC.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block text-xs text-gray-600 hover:text-[#1B5E3B] py-0.5 leading-snug break-inside-avoid"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <section id="who-may-list">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  1. Who May Advertise
                </h2>
                <p>Only the following parties may advertise a property on KejaLens:</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    <strong>Property owners</strong> who have legal title to or beneficial ownership
                    of the property.
                  </li>
                  <li>
                    <strong>Authorised agents or managers</strong> who hold a current written
                    instruction (mandate or letter of authority) from the property owner.
                  </li>
                  <li>
                    <strong>Licensed estate agents</strong> acting with a valid client mandate,
                    expected to hold current EARB registration under the{' '}
                    <em>Estate Agents Act Cap 533</em>.
                  </li>
                  <li>
                    <strong>Property developers</strong> advertising their own developments, or
                    agents with written authority from developers.
                  </li>
                </ul>
                {/* LEGAL REVIEW NEEDED: Confirm whether mandatory EARB verification at upload time is required, or whether the advisory language above is sufficient under Cap 533. */}
              </section>

              <section id="verification">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  2. Verification Before Publishing
                </h2>
                <p>
                  KejaLens requires advertisers to pass a verification check before a listing is set
                  to PUBLISHED status. The required verification level depends on the
                  advertiser&apos;s role:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    <strong>Property owners:</strong> IDENTITY_VERIFIED minimum; OWNERSHIP_VERIFIED
                    strongly recommended.
                  </li>
                  <li>
                    <strong>Agents and managers:</strong> AUTHORITY_VERIFIED required (ownership
                    evidence plus signed instruction from the owner).
                  </li>
                  <li>
                    <strong>Professional estate agents:</strong> PROFESSIONAL_VERIFIED required
                    (EARB registration and current practising certificate).
                  </li>
                </ul>
                <p className="mt-2">
                  See the{' '}
                  <a href="/property-verification-policy" className="text-[#1B5E3B] underline">
                    Property Verification Policy
                  </a>{' '}
                  for the full verification process and document requirements.
                </p>
              </section>

              <section id="accuracy">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  3. Accuracy Requirements
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    The listing title must accurately describe the property type, bedrooms, and
                    location.
                  </li>
                  <li>
                    The description must not contain misleading statements about the property, its
                    location, its condition, or the terms of sale or tenancy.
                  </li>
                  <li>
                    Bedroom and bathroom counts, floor area, land size, and listed amenities must be
                    truthful. Do not list an amenity (e.g. swimming pool, gym, borehole) that the
                    property does not have.
                  </li>
                  <li>
                    Location pins must be placed at or near the actual property address, not at an
                    approximate or unrelated location.
                  </li>
                </ul>
              </section>

              <section id="photos">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  4. Photo Requirements
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    All photos must be{' '}
                    <strong>actual photographs of the property being advertised</strong>.
                  </li>
                  <li>Stock photography — from any source — is prohibited.</li>
                  <li>
                    AI-generated imagery or digitally rendered visualisations presented as real
                    photographs are prohibited. Where renders are used for off-plan properties, they
                    must be clearly labelled as &ldquo;Artist&apos;s impression&rdquo; or similar.
                  </li>
                  <li>
                    Photos from a different property (even if the same type or block) must not be
                    used for a specific property listing.
                  </li>
                  <li>
                    Photos must not be digitally altered in ways that materially misrepresent the
                    property (e.g. removing structural defects, adding furniture that is not
                    present, altering room dimensions).
                  </li>
                  <li>
                    Property owners retain copyright in their own photos. By uploading, you confirm
                    you hold the rights to use the images and grant KejaLens a licence to display
                    them, as described in the Terms and Conditions.
                  </li>
                </ul>
              </section>

              <section id="price">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  5. Price Accuracy
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    The advertised price must be the actual asking price. Teaser prices, conditional
                    prices, or prices for a different unit are prohibited.
                  </li>
                  <li>
                    If additional mandatory costs apply (service charges, legal fees, agency fees),
                    these must be disclosed in the listing description; they may not be hidden.
                  </li>
                  <li>
                    For rental properties, the listed price must be the monthly rent. Deposit
                    requirements may be stated in the description but must not be conflated with the
                    monthly rent in the price field.
                  </li>
                </ul>
              </section>

              <section id="availability">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  6. Availability Updates
                </h2>
                <p>
                  You must update or remove your listing promptly when any of the following occur:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>The property is let or tenancy contracts are exchanged.</li>
                  <li>The property is sold or sale contracts are exchanged.</li>
                  <li>The asking price changes materially (more than 5%).</li>
                  <li>
                    Key property details change (e.g. the property has been renovated, a bedroom has
                    been added or removed).
                  </li>
                  <li>The property is taken off the market.</li>
                </ul>
                <p className="mt-2">
                  Listings that remain active after a property is let or sold mislead property
                  hunters and waste their time. Repeated failure to update listings may result in
                  account suspension.
                </p>
              </section>

              <section id="contact-details">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  7. Contact Details
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Contact details associated with a listing must be the actual advertiser&apos;s
                    contact details.
                  </li>
                  <li>
                    You may not list a third party&apos;s phone number or email without their
                    explicit consent.
                  </li>
                  <li>
                    Contact details must not be used to redirect enquiries away from the platform to
                    fraudulent schemes or unrelated services.
                  </li>
                </ul>
              </section>

              <section id="prohibited">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  8. Prohibited Listings
                </h2>
                <p className="mb-3">The following are strictly prohibited:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Duplicate listings:</strong> Advertising the same property in more than
                    one concurrent active listing, whether identical or slightly varied.
                  </li>
                  <li>
                    <strong>Listings without authority:</strong> Advertising a property you do not
                    own and have no written authority to advertise.
                  </li>
                  <li>
                    <strong>Fraudulent listings:</strong> Advertising a property that does not
                    exist, or misrepresenting the ownership of a property with intent to deceive.
                  </li>
                  <li>
                    <strong>Advance-fee listings:</strong> Listings used to solicit deposits,
                    &ldquo;holding fees&rdquo;, or other payments before the legitimate exchange of
                    contracts.
                  </li>
                  <li>
                    <strong>Impersonation:</strong> Advertising a property under a false identity or
                    claiming to be the property owner when you are not.
                  </li>
                  <li>
                    <strong>Already-let or already-sold properties:</strong> Listing a property that
                    has already been let or sold and is no longer available.
                  </li>
                  <li>
                    <strong>Properties with disputed title:</strong> Listing a property where
                    ownership is subject to an unresolved legal dispute, without disclosing that
                    fact.
                  </li>
                </ul>
              </section>

              <section id="sanctions">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  9. Consequences of Violations
                </h2>
                <p>Violation of this Policy may result in one or more of the following:</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Immediate removal of the offending listing.</li>
                  <li>Temporary suspension of advertising privileges.</li>
                  <li>Permanent ban from the platform.</li>
                  <li>
                    Referral to relevant Kenyan authorities (for fraud, criminal impersonation, or
                    offences under the <em>Computer Misuse and Cybercrimes Act 2018</em>).
                  </li>
                </ul>
                <p className="mt-2">
                  Where KejaLens takes action against a listing or account, we will notify the
                  account holder by email. Appeals may be submitted to{' '}
                  <a
                    href={`mailto:${COMPANY_INFO.emails.support}`}
                    className="text-[#1B5E3B] underline"
                  >
                    {COMPANY_INFO.emails.support}
                  </a>
                  .
                </p>
              </section>

              <section id="report">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  10. How to Report a Listing
                </h2>
                <p>If you believe a listing violates this Policy, you can report it in two ways:</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    Click the <strong>&ldquo;Report Property&rdquo;</strong> button on the listing
                    page. This creates an internal fraud report and notifies our review team.
                  </li>
                  <li>
                    Email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>{' '}
                    with the listing URL and details of your concern.
                  </li>
                </ul>
                <p className="mt-2">
                  We review all reports and aim to take action within 3 business days. We preserve
                  evidence in accordance with our legal obligations while investigations are open.
                </p>
              </section>

              <section id="complaints">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  11. Complaints and Escalation
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Contact KejaLens:</strong> Email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                    . We aim to acknowledge within 2 working days and resolve within 30 days.
                  </li>
                  <li>
                    <strong>Escalation (after 30 days):</strong> If your complaint is unresolved,
                    you may refer it to the{' '}
                    <a
                      href="https://consumerprotection.or.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B5E3B] underline"
                    >
                      Consumer Federation of Kenya
                    </a>{' '}
                    or to the appropriate Kenyan court.
                  </li>
                </ol>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  12. Contact
                </h2>
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-gray-900">Listings Policy Contact</p>
                  <p className="text-gray-700">{BUSINESS_NAME}</p>
                  <p className="text-gray-700">{REGISTERED_ADDRESS}</p>
                  <p className="text-gray-700">{PO_BOX}</p>
                  <p className="text-gray-700">
                    Email:{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                  </p>
                  <p className="text-gray-700">
                    Phone:{' '}
                    <a href={`tel:${COMPANY_INFO.phones[0]}`} className="text-[#1B5E3B] underline">
                      {COMPANY_INFO.phones[0]}
                    </a>{' '}
                    ·{' '}
                    <a href={`tel:${COMPANY_INFO.phones[1]}`} className="text-[#1B5E3B] underline">
                      {COMPANY_INFO.phones[1]}
                    </a>
                  </p>
                </div>
              </section>

              {/* Other legal pages */}
              <div className="border-t border-gray-200 pt-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
                  Other Legal Pages
                </p>
                <div className="flex flex-wrap gap-2">
                  {otherLegalPages.map((p) => (
                    <a
                      key={p.href}
                      href={p.href}
                      className="text-xs rounded-full border border-[#1B5E3B] text-[#1B5E3B] px-3 py-1.5 hover:bg-[#1B5E3B] hover:text-white transition-colors"
                    >
                      {p.label}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
