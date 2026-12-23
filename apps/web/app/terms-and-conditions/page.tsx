import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import {
  COMPANY_INFO,
  BUSINESS_NAME,
  TRADING_NAME,
  BUSINESS_REG_NUMBER,
  DIRECTOR_NAME,
  REGISTERED_ADDRESS,
  PO_BOX,
  OPERATIONAL_OFFICES,
} from '../../lib/company-info';

export function generateMetadata(): Metadata {
  return {
    title: 'Terms and Conditions | KejaLens',
    description:
      'Terms and Conditions governing use of the KejaLens property marketplace, operated by KEJALENS ASSET VENTURES (BN-2OS9MPY8).',
    openGraph: {
      title: 'Terms and Conditions | KejaLens',
      description:
        'Terms and Conditions governing use of the KejaLens property marketplace, operated by KEJALENS ASSET VENTURES (BN-2OS9MPY8).',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'operating-entity', label: '1. Operating Entity' },
  { id: 'the-marketplace', label: '2. The Marketplace' },
  { id: 'account-eligibility', label: '3. Account Eligibility' },
  { id: 'account-security', label: '4. Account Security' },
  { id: 'user-responsibilities', label: '5. User Responsibilities' },
  { id: 'prohibited-conduct', label: '6. Prohibited Conduct' },
  { id: 'property-owner-obligations', label: '7. Property Owner Obligations' },
  { id: 'estate-agent-obligations', label: '8. Estate Agent Obligations' },
  { id: 'agency-developer-obligations', label: '9. Agency and Developer Obligations' },
  { id: 'listing-standards', label: '10. Listing Standards' },
  { id: 'intellectual-property', label: '11. Intellectual Property' },
  { id: 'ugc-licence', label: '12. User Content Licence' },
  { id: 'subscriptions-payments', label: '13. Subscriptions and Payments' },
  { id: 'cancellation-refunds', label: '14. Cancellation and Refunds' },
  { id: 'suspension-termination', label: '15. Suspension and Termination' },
  { id: 'limitation-of-liability', label: '16. Limitation of Liability' },
  { id: 'governing-law', label: '17. Governing Law' },
  { id: 'changes', label: '18. Changes to These Terms' },
  { id: 'complaints', label: '19. Complaints and Dispute Resolution' },
  { id: 'contact', label: '20. Contact' },
];

const otherLegalPages = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Property Listing Policy', href: '/property-listing-policy' },
  { label: 'Property Verification Policy', href: '/property-verification-policy' },
  { label: 'Subscription & Refund Policy', href: '/subscription-and-refund-policy' },
];

export default function TermsAndConditionsPage() {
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
              Terms and Conditions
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
                <span>KejaLens is a property advertising marketplace operated by <strong>KEJALENS ASSET VENTURES</strong> (BN-2OS9MPY8). We are not an estate agent and are not a party to any transaction.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>You must be 18 or older and legally capable of entering contracts under Kenyan law.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>Advertisers must own the property or hold written authority to advertise it. Listings must be accurate and updated when a property is let or sold.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>Professional estate agents are expected to hold current EARB registration, as required by the Estate Agents Act Cap 533.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>Refunds are considered within 7 days of purchase if the listing has not been published. See the Subscription &amp; Refund Policy for detail.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>These Terms are governed by the laws of Kenya. Courts of Kenya have jurisdiction.</span>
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

              <section id="operating-entity">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  1. Operating Entity
                </h2>
                <p>
                  {TRADING_NAME} (&ldquo;KejaLens&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;,
                  &ldquo;our&rdquo;) is the trading name of <strong>{BUSINESS_NAME}</strong>,
                  registered as a business name under the{' '}
                  <em>Registration of Business Names Act, Cap 499 (Kenya)</em>, registration number{' '}
                  <strong>{BUSINESS_REG_NUMBER}</strong>, proprietor{' '}
                  <strong>{DIRECTOR_NAME}</strong>.
                </p>
                <p className="mt-2">
                  Registered address: {REGISTERED_ADDRESS}; {PO_BOX}.
                  Operational offices: {OPERATIONAL_OFFICES}.
                </p>
                <p className="mt-2">
                  By accessing or using the KejaLens platform at{' '}
                  <a
                    href="https://kejalens.ellines.co.ke"
                    className="text-[#1B5E3B] underline"
                  >
                    kejalens.ellines.co.ke
                  </a>
                  , you agree to these Terms and Conditions (&ldquo;Terms&rdquo;).
                </p>
              </section>

              <section id="the-marketplace">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  2. The Marketplace
                </h2>
                <p>
                  KejaLens is an online property advertising and marketplace platform that enables
                  property owners, estate agents, agencies, and developers to advertise properties
                  for rent, sale, short stay, land, or development to prospective tenants, buyers,
                  and investors in Kenya.
                </p>
                <p className="mt-2">
                  <strong>KejaLens is a platform intermediary — not an estate agent.</strong> We
                  are not a party to any tenancy agreement, sale contract, or other transaction
                  that may arise from use of the platform. We do not hold deposits, conclude
                  contracts on behalf of parties, or provide estate agency services.
                </p>
                {/* LEGAL REVIEW NEEDED: Confirm that platform-only operation is consistent with the Estate Agents Act Cap 533 and that EARB registration is not required for this business model. */}
              </section>

              <section id="account-eligibility">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  3. Account Eligibility
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>You must be at least 18 years of age.</li>
                  <li>You must be legally capable of entering binding contracts under Kenyan law.</li>
                  <li>
                    You must be a Kenyan resident, a Kenyan citizen, or have a legitimate interest
                    in Kenyan property.
                  </li>
                  <li>
                    By registering, you confirm that the information you provide is accurate and
                    complete, and that you meet the above requirements.
                  </li>
                </ul>
              </section>

              <section id="account-security">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  4. Account Security
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Keep your password confidential. Do not share it with anyone.</li>
                  <li>
                    Notify us immediately at{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>{' '}
                    if you suspect unauthorised access.
                  </li>
                  <li>
                    You are responsible for all activity that occurs under your account unless you
                    have notified us of a suspected breach.
                  </li>
                  <li>
                    We may suspend accounts where we have reasonable grounds to believe security
                    has been compromised.
                  </li>
                </ul>
              </section>

              <section id="user-responsibilities">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  5. User Responsibilities
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Provide accurate registration information and keep it current.</li>
                  <li>
                    Use the platform only for lawful purposes consistent with Kenyan law, including
                    the <em>Computer Misuse and Cybercrimes Act 2018</em> and the{' '}
                    <em>Consumer Protection Act 2012</em>.
                  </li>
                  <li>Not impersonate any person, entity, or KejaLens staff.</li>
                  <li>Not use the platform to facilitate fraud or financial crime.</li>
                  <li>
                    Not use automated tools, bots, or scraping software to access the platform
                    without prior written consent from KejaLens.
                  </li>
                </ul>
              </section>

              <section id="prohibited-conduct">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  6. Prohibited Conduct
                </h2>
                <p className="mb-3">The following are strictly prohibited:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>Posting fake, duplicate, or misleading property listings.</li>
                  <li>
                    Advertising properties you do not own or have no written authority to advertise.
                  </li>
                  <li>
                    Using stock photography, AI-generated imagery, or images from other properties
                    in listings.
                  </li>
                  <li>
                    Soliciting deposits, advance fees, or payments before the legitimate exchange of
                    contracts.
                  </li>
                  <li>
                    Impersonating property owners, estate agents, or KejaLens staff or
                    administrators.
                  </li>
                  <li>Engaging in any form of harassment toward other users.</li>
                  <li>
                    Attempting to interfere with platform security, infrastructure, or other users&apos;
                    accounts.
                  </li>
                </ul>
              </section>

              <section id="property-owner-obligations">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  7. Property Owner Obligations
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Ownership or authority:</strong> You must own the property or hold
                    written authority from the owner to advertise it.
                  </li>
                  <li>
                    <strong>Accuracy:</strong> All listing information — title, description, price,
                    location, photographs, and specifications — must be truthful and must accurately
                    represent the property.
                  </li>
                  <li>
                    <strong>Availability:</strong> Update or remove your listing promptly when the
                    property is let, sold, or no longer available.
                  </li>
                  <li>
                    <strong>Price:</strong> The advertised price must be the actual asking price,
                    not a teaser or conditional figure.
                  </li>
                  <li>
                    <strong>Verification:</strong> You may be required to submit verification
                    documents before your listing is published. See the{' '}
                    <a
                      href="/property-verification-policy"
                      className="text-[#1B5E3B] underline"
                    >
                      Property Verification Policy
                    </a>
                    .
                  </li>
                </ul>
              </section>

              <section id="estate-agent-obligations">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  8. Estate Agent Obligations
                </h2>
                {/* LEGAL REVIEW NEEDED: Confirm EARB registration is mandatory for professional agents advertising on KejaLens under Cap 533. Consider whether mandatory verification vs. advisory language is appropriate pending legal advice. */}
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Professional estate agents are expected to hold current registration with the{' '}
                    <strong>Estate Agents Registration Board (EARB)</strong> as required by the{' '}
                    <em>Estate Agents Act, Cap 533 (Kenya)</em>.
                  </li>
                  <li>
                    Agents must hold a valid written instruction from the property owner before
                    advertising any property.
                  </li>
                  <li>
                    Agents must correctly represent themselves — do not claim to be the property
                    owner if you are not.
                  </li>
                  <li>
                    Agents who obtain PROFESSIONAL_VERIFIED status on KejaLens must keep their EARB
                    registration current and notify us of any lapse, suspension, or cancellation.
                  </li>
                  <li>
                    Listings advertised by an agent must accurately state that the advertiser is
                    acting as an agent.
                  </li>
                </ul>
              </section>

              <section id="agency-developer-obligations">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  9. Agency and Developer Obligations
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Property agencies and developers must register an organisation account and
                    ensure their organisation profile accurately describes their business.
                  </li>
                  <li>
                    All agents operating under an agency account must comply with these Terms in
                    their individual capacity.
                  </li>
                  <li>
                    Off-plan developments must clearly state the anticipated completion date,
                    development stage, and any risks associated with off-plan purchasing.
                  </li>
                  <li>
                    Developers must not misrepresent unit availability, pricing, or timelines.
                  </li>
                </ul>
              </section>

              <section id="listing-standards">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  10. Listing Standards
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Authenticity:</strong> Photographs must be actual photos of the
                    advertised property. Stock images, digitally altered misleading images, and
                    AI-generated imagery are prohibited.
                  </li>
                  <li>
                    <strong>No duplicates:</strong> Each property may appear in one active listing
                    at a time. Identical or near-identical duplicate listings will be removed.
                  </li>
                  <li>
                    <strong>No misleading descriptions:</strong> Descriptions must not overstate
                    property features, amenities, or location.
                  </li>
                  <li>
                    <strong>Contact details:</strong> Contact information in a listing must be the
                    actual advertiser&apos;s details — not a third party&apos;s number used without consent.
                  </li>
                </ul>
              </section>

              <section id="intellectual-property">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  11. Intellectual Property
                </h2>
                <p>
                  The KejaLens brand, logo, platform design, software, and proprietary technology
                  are owned by or exclusively licensed to <strong>{BUSINESS_NAME}</strong>. No
                  licence to use KejaLens intellectual property is granted other than as strictly
                  necessary to access and use the platform in accordance with these Terms.
                </p>
                <p className="mt-2">
                  User-generated content (listings, images, descriptions) remains the intellectual
                  property of its author, subject to the licence granted in section 12 below.
                </p>
              </section>

              <section id="ugc-licence">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  12. User Content Licence
                </h2>
                <p>
                  By posting content (listings, images, descriptions) on KejaLens, you grant{' '}
                  <strong>{BUSINESS_NAME}</strong> a non-exclusive, worldwide, royalty-free licence
                  to display, reproduce, distribute, and promote that content on the platform, in
                  marketing materials, and in communications related to your listing.
                </p>
                <p className="mt-2">
                  This licence ends when you permanently remove the content from the platform or
                  close your account, except where content has been included in archived materials
                  or regulatory records.
                </p>
                <p className="mt-2">
                  You confirm that you have the rights to post any content you upload and that it
                  does not infringe the intellectual property rights of any third party.
                </p>
              </section>

              <section id="subscriptions-payments">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  13. Subscriptions and Payments
                </h2>
                <p>
                  Subscription packages, pricing, listing durations, featured listing entitlements,
                  and contact entitlements are described in our{' '}
                  <a
                    href="/subscription-and-refund-policy"
                    className="text-[#1B5E3B] underline"
                  >
                    Subscription and Refund Policy
                  </a>
                  .
                </p>
                <p className="mt-2">
                  All prices are in Kenyan Shillings (KES). Payment must be made in full before a
                  subscription is activated. KejaLens does not currently operate auto-renewal.
                </p>
                <p className="mt-2">
                  We reserve the right to change subscription pricing with 30 days&apos; notice. Active
                  subscriptions will not be changed during their current term.
                </p>
              </section>

              <section id="cancellation-refunds">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  14. Cancellation and Refunds
                </h2>
                <p>
                  Cancellation and refund terms are set out in full in the{' '}
                  <a
                    href="/subscription-and-refund-policy"
                    className="text-[#1B5E3B] underline"
                  >
                    Subscription and Refund Policy
                  </a>
                  . In summary: refunds are considered within 7 days of purchase where the listing
                  has not been published; no refund is available after a listing has been published
                  and made visible on the platform.
                </p>
              </section>

              <section id="suspension-termination">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  15. Suspension and Termination
                </h2>
                <p>
                  We may suspend or terminate accounts and remove listings that breach these Terms,
                  the{' '}
                  <a
                    href="/property-listing-policy"
                    className="text-[#1B5E3B] underline"
                  >
                    Property Listing Policy
                  </a>
                  , or the{' '}
                  <a
                    href="/property-verification-policy"
                    className="text-[#1B5E3B] underline"
                  >
                    Property Verification Policy
                  </a>
                  .
                </p>
                <p className="mt-2">
                  Where the breach poses an immediate risk to users or to the integrity of the
                  platform (e.g. fraud, impersonation), suspension may occur without prior notice.
                  In other cases, we will endeavour to give reasonable notice.
                </p>
                <p className="mt-2">
                  You may appeal a suspension decision by contacting{' '}
                  <a
                    href={`mailto:${COMPANY_INFO.emails.support}`}
                    className="text-[#1B5E3B] underline"
                  >
                    {COMPANY_INFO.emails.support}
                  </a>
                  .
                </p>
                <p className="mt-2">
                  Serious violations — including but not limited to fraud, criminal impersonation,
                  and violation of the <em>Computer Misuse and Cybercrimes Act 2018</em> — may be
                  referred to the relevant Kenyan authorities.
                </p>
              </section>

              <section id="limitation-of-liability">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  16. Limitation of Liability
                </h2>
                {/* LEGAL REVIEW NEEDED: Confirm that these limitation of liability clauses are enforceable under the Consumer Protection Act 2012 (Act No. 46 of 2012) and that they do not breach any mandatory consumer protections under Kenyan law. */}
                <p>
                  To the maximum extent permitted by the{' '}
                  <em>Consumer Protection Act 2012</em> and other applicable Kenyan law:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    KejaLens is a platform intermediary. We are not responsible for the accuracy of
                    listing information provided by advertisers, or for any loss arising from
                    reliance on such information.
                  </li>
                  <li>
                    We are not responsible for the conduct of any user, advertiser, tenant, buyer,
                    or agent using the platform.
                  </li>
                  <li>
                    We are not liable for indirect, special, or consequential loss or loss of
                    profits.
                  </li>
                  <li>
                    Nothing in these Terms limits liability for death or personal injury caused by
                    our negligence or for any other liability that cannot be excluded under Kenyan
                    law.
                  </li>
                </ul>
                <p className="mt-2">
                  We always recommend that users independently verify property ownership, title,
                  and legal encumbrances before entering into any transaction.
                </p>
              </section>

              <section id="governing-law">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  17. Governing Law
                </h2>
                <p>
                  These Terms are governed exclusively by the laws of the Republic of Kenya.
                  Disputes arising from or in connection with these Terms shall be subject to the
                  exclusive jurisdiction of the courts of Kenya.
                </p>
              </section>

              <section id="changes">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  18. Changes to These Terms
                </h2>
                <p>
                  We may update these Terms from time to time. Material changes — those that affect
                  your rights or obligations — will be notified by email or by a prominent notice on
                  the platform at least <strong>30 days</strong> before they take effect. Minor
                  changes (such as corrections or clarifications) may take effect sooner.
                </p>
                <p className="mt-2">
                  Continued use of the platform after the effective date of a change constitutes
                  acceptance of the revised Terms.
                </p>
              </section>

              <section id="complaints">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  19. Complaints and Dispute Resolution
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Step 1 — Contact KejaLens:</strong> Email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                    . We aim to acknowledge complaints within 2 working days and resolve them
                    within 14 working days. Complex matters may take up to 30 days.
                  </li>
                  <li>
                    <strong>Step 2 — Escalation (after 30 days):</strong> If your complaint
                    remains unresolved, you may refer it to the{' '}
                    <a
                      href="https://consumerprotection.or.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B5E3B] underline"
                    >
                      Consumer Federation of Kenya
                    </a>{' '}
                    or seek redress in the appropriate Kenyan court.
                  </li>
                  <li>
                    <strong>Data protection complaints</strong> may also be referred to the{' '}
                    <a
                      href="https://www.odpc.go.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B5E3B] underline"
                    >
                      Office of the Data Protection Commissioner (ODPC)
                    </a>
                    .
                  </li>
                </ol>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  20. Contact
                </h2>
                {/* Contact & Complaints card */}
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-gray-900">{BUSINESS_NAME}</p>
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
                    </a>
                    {' '}·{' '}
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
