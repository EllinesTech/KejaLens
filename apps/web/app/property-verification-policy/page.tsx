import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO, BUSINESS_NAME, REGISTERED_ADDRESS, PO_BOX } from '../../lib/company-info';

export function generateMetadata(): Metadata {
  return {
    title: 'Property Verification Policy | KejaLens',
    description:
      'How KejaLens verifies property ownership and advertiser identity. Verification levels, accepted documents, storage, and how to report suspected fraud.',
    openGraph: {
      title: 'Property Verification Policy | KejaLens',
      description:
        'KejaLens verification levels, accepted documents, secure storage, and fraud reporting.',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'purpose', label: '1. Purpose' },
  { id: 'verification-levels', label: '2. Verification Levels and Badges' },
  { id: 'ownership-documents', label: '3. Ownership Evidence Documents' },
  { id: 'professional-documents', label: '4. Professional Agent Documents' },
  { id: 'review-process', label: '5. Review Process' },
  { id: 'badge-display', label: '6. Badge Display Rules' },
  { id: 'document-security', label: '7. Document Security' },
  { id: 'expiry-renewal', label: '8. Expiry and Renewal' },
  { id: 'disclaimer', label: '9. Disclaimer' },
  { id: 'fraud-reporting', label: '10. Reporting Suspected Fraud' },
  { id: 'complaints', label: '11. Complaints and Escalation' },
  { id: 'contact', label: '12. Contact' },
];

const otherLegalPages = [
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Property Listing Policy', href: '/property-listing-policy' },
  { label: 'Subscription & Refund Policy', href: '/subscription-and-refund-policy' },
];

type BadgeDef = {
  status: string;
  label: string;
  colour: string;
  description: string;
};

const BADGES: BadgeDef[] = [
  {
    status: 'UNVERIFIED',
    label: 'Unverified',
    colour: 'bg-gray-100 text-gray-700',
    description:
      'Account created. No verification has been submitted or completed. Listings may not be published.',
  },
  {
    status: 'IDENTITY_VERIFIED',
    label: 'Identity Verified',
    colour: 'bg-blue-100 text-blue-800',
    description:
      'Phone OTP and email verified. The user has confirmed they control the registered contact channels.',
  },
  {
    status: 'OWNERSHIP_PENDING',
    label: 'Ownership Pending',
    colour: 'bg-amber-100 text-amber-800',
    description:
      'Ownership evidence has been submitted and is awaiting administrator review. Listings may be in draft during this stage.',
  },
  {
    status: 'OWNERSHIP_VERIFIED',
    label: 'Ownership Verified',
    colour: 'bg-emerald-100 text-emerald-800',
    description:
      'Ownership evidence has been reviewed and accepted by KejaLens administrators. The advertiser has demonstrated a credible claim of ownership or interest in the property.',
  },
  {
    status: 'AUTHORITY_VERIFIED',
    label: 'Authority Verified',
    colour: 'bg-emerald-100 text-emerald-800',
    description:
      'The advertiser is acting as an agent or property manager and has provided verified evidence of a written instruction from the property owner.',
  },
  {
    status: 'PROFESSIONAL_VERIFIED',
    label: 'Professional Verified',
    colour: 'bg-purple-100 text-purple-800',
    description:
      'The advertiser is a professional estate agent whose EARB registration and current practising certificate have been reviewed and accepted.',
  },
  {
    status: 'REJECTED',
    label: 'Rejected',
    colour: 'bg-red-100 text-red-700',
    description:
      'Submitted evidence was not accepted. The advertiser has been notified and may submit corrected documents.',
  },
  {
    status: 'SUSPENDED',
    label: 'Suspended',
    colour: 'bg-red-100 text-red-700',
    description:
      'Verification has been suspended by KejaLens administrators, typically due to a fraud report or compliance concern.',
  },
  {
    status: 'EXPIRED',
    label: 'Expired',
    colour: 'bg-gray-100 text-gray-700',
    description:
      'Verification has passed its expiry date and must be renewed before the badge is displayed or listings are published.',
  },
];

export default function PropertyVerificationPolicyPage() {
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
              Property Verification Policy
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
                  Verification badges are displayed only when a formal check has been completed and
                  recorded — never based on self-declaration alone.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  There are nine verification statuses. The most meaningful are Ownership Verified,
                  Authority Verified, and Professional Verified.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Verification documents are stored encrypted and are never publicly accessible.
                  Only authorised administrators can view them, and all access is logged.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  KejaLens reviews documents but cannot guarantee current legal ownership. Always
                  conduct independent due diligence before entering any property transaction.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>Verification badges expire after 12 months and must be renewed.</span>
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

              <section id="purpose">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  1. Purpose
                </h2>
                <p>
                  KejaLens operates a property verification programme to protect buyers, tenants,
                  and investors from fraud. Property fraud — including listing properties under
                  false ownership or forging title documents — causes serious financial and personal
                  harm. This Policy sets out how KejaLens verifies advertisers and what each
                  verification badge means.
                </p>
              </section>

              <section id="verification-levels">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  2. Verification Levels and Badges
                </h2>
                <p className="mb-4">
                  Each advertiser account has a verification status. The table below describes each
                  status and what it means for users viewing that advertiser&apos;s listings.
                </p>
                <div className="space-y-3">
                  {BADGES.map((badge) => (
                    <div
                      key={badge.status}
                      className="flex gap-4 p-4 rounded-lg border border-gray-200 bg-white"
                    >
                      <div className="shrink-0 pt-0.5">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.colour}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700">{badge.description}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section id="ownership-documents">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  3. Accepted Ownership Evidence Documents
                </h2>
                <p className="mb-3">
                  To achieve OWNERSHIP_VERIFIED status, advertisers must submit at least one of the
                  following:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Title Deed</strong> — a copy of the registered title deed under the{' '}
                    <em>Land Registration Act 2012</em>.
                  </li>
                  <li>
                    <strong>Land Sale Agreement</strong> — a signed sale agreement confirming the
                    purchase of the property.
                  </li>
                  <li>
                    <strong>Official Land Search</strong> — a current official search from the Lands
                    Registry confirming ownership.
                  </li>
                  <li>
                    <strong>Letter of Allotment</strong> — a letter from the relevant authority
                    allotting the land, for newly allocated plots.
                  </li>
                </ul>
                <p className="mt-3 text-xs text-gray-500 italic">
                  Disclaimer: KejaLens reviews submitted documents but cannot guarantee that the
                  document is authentic, current, or that the submitter is currently the legal owner
                  at the time of a transaction. Documents are reviewed as a fraud deterrent; they do
                  not constitute legal due diligence. Always instruct a Kenyan advocate to conduct a
                  full title search before entering any property transaction.
                </p>
                <p className="mt-2 mb-3">
                  Advertisers must also submit a valid identity document alongside ownership
                  evidence:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    National Identity Card (clear scan or photo; all four corners visible, both
                    sides).
                  </li>
                  <li>Kenyan Passport (photo page).</li>
                </ul>
              </section>

              <section id="professional-documents">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  4. Professional Agent Documents
                </h2>
                {/* LEGAL REVIEW NEEDED: Confirm EARB registration requirements and current practising certificate format under Cap 533. */}
                <p className="mb-3">
                  To achieve PROFESSIONAL_VERIFIED status as an estate agent, the following must be
                  submitted:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>EARB Registration Certificate</strong> — certificate of registration
                    from the Estate Agents Registration Board (EARB) under the{' '}
                    <em>Estate Agents Act Cap 533</em>.
                  </li>
                  <li>
                    <strong>Current Practising Certificate</strong> — EARB-issued practising
                    certificate valid for the current year.
                  </li>
                  <li>
                    <strong>Identity document</strong> — National ID or Passport as above.
                  </li>
                </ul>
                <p className="mt-3">
                  For AUTHORITY_VERIFIED status (agents or managers who are not estate agents):
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    Signed letter of instruction or management authority from the property owner.
                  </li>
                  <li>Copy of the property owner&apos;s identity document.</li>
                  <li>Your own identity document.</li>
                </ul>
              </section>

              <section id="review-process">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  5. Review Process
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    Log in and navigate to{' '}
                    <a href="/account/verification" className="text-[#1B5E3B] underline">
                      Account &rsaquo; Verification
                    </a>
                    .
                  </li>
                  <li>Upload the required documents for your verification level.</li>
                  <li>
                    Our administrators review submitted documents within{' '}
                    <strong>5 business days</strong>. Documents are scanned for malware before
                    review.
                  </li>
                  <li>
                    We may request additional documents or clarification. You will be notified by
                    email.
                  </li>
                  <li>
                    Verification decisions (approved or rejected) are communicated by email and
                    visible in your account dashboard.
                  </li>
                </ol>
              </section>

              <section id="badge-display">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  6. Badge Display Rules
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Verification badges are displayed on advertiser profiles and listing cards only
                    when a formal verification is current (not expired, not suspended, not
                    rejected).
                  </li>
                  <li>
                    Badges are never displayed based on self-declaration — only after documentary
                    evidence has been reviewed and accepted by an authorised administrator.
                  </li>
                  <li>
                    If a verification expires or is suspended, the badge is automatically removed
                    from the advertiser&apos;s profile and listings until the verification is
                    renewed and accepted.
                  </li>
                </ul>
              </section>

              <section id="document-security">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  7. Document Security
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>All verification documents are encrypted at rest.</li>
                  <li>
                    Documents are <strong>never publicly accessible</strong>. Access is restricted
                    to authorised administrators only.
                  </li>
                  <li>
                    Every administrator access to a document is logged in a tamper-evident audit
                    trail with the administrator&apos;s identity, action, and timestamp.
                  </li>
                  <li>Documents are served only after a malware scan confirms a CLEAN status.</li>
                  <li>
                    For the full data retention schedule for verification documents, see the{' '}
                    <a href="/privacy-policy#retention" className="text-[#1B5E3B] underline">
                      Privacy Policy — Data Retention
                    </a>
                    .
                  </li>
                </ul>
              </section>

              <section id="expiry-renewal">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  8. Expiry and Renewal
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    All verification levels expire after <strong>12 months</strong> from the date of
                    approval.
                  </li>
                  <li>
                    You will receive an email reminder <strong>30 days before expiry</strong>.
                  </li>
                  <li>To renew, submit current documents via your account verification page.</li>
                  <li>
                    If a verification expires and is not renewed, your badge is removed and new
                    listings cannot be published until renewal is approved.
                  </li>
                  <li>
                    For professional agents, the EARB practising certificate must remain current. If
                    your EARB registration lapses, notify KejaLens immediately so that your
                    PROFESSIONAL_VERIFIED status can be updated.
                  </li>
                </ul>
              </section>

              <section id="disclaimer">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  9. Disclaimer
                </h2>
                <p>
                  KejaLens verification reduces but does not eliminate the risk of fraud.
                  Verification badges indicate that:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>The advertiser submitted specific documents.</li>
                  <li>Those documents appeared genuine and consistent at the time of review.</li>
                  <li>The review was conducted in good faith by a KejaLens administrator.</li>
                </ul>
                <p className="mt-2">
                  Verification badges do <strong>not</strong> guarantee:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>That the advertiser is the current legal owner at the time you transact.</li>
                  <li>That the title is free of encumbrances, charges, or disputes.</li>
                  <li>That the transaction will complete successfully.</li>
                </ul>
                <p className="mt-2 font-semibold text-[#C4622D]">
                  Always instruct a Kenyan advocate to conduct an independent land search and title
                  verification before paying any deposit or signing any agreement.
                </p>
              </section>

              <section id="fraud-reporting">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  10. Reporting Suspected Fraud
                </h2>
                <p>If you suspect a property listing or advertiser is fraudulent:</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    Click the <strong>&ldquo;Report Property&rdquo;</strong> button on the listing
                    page.
                  </li>
                  <li>
                    Email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>{' '}
                    with the subject line &ldquo;Fraud Report&rdquo;, the listing URL, and details
                    of your concern.
                  </li>
                </ul>
                <p className="mt-2">
                  Where a fraud report is open against a listing or account, we preserve all
                  relevant evidence in accordance with our legal obligations and will not delete it
                  until the investigation concludes.
                </p>
                <p className="mt-2">
                  We may report suspected criminal activity (including land fraud) to the relevant
                  Kenyan authorities, including the DCI or the relevant prosecutor.
                </p>
              </section>

              <section id="complaints">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  11. Complaints and Escalation
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Contact KejaLens:</strong> To appeal a verification decision or raise a
                    concern, email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                    . We aim to acknowledge within 2 working days and respond within 30 days.
                  </li>
                  <li>
                    <strong>Escalation (after 30 days):</strong> If your complaint is unresolved,
                    you may refer it to the appropriate Kenyan authority or court.
                  </li>
                </ol>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  12. Contact
                </h2>
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-gray-900">Verification &amp; Fraud Contact</p>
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
