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
} from '../../lib/company-info';

export function generateMetadata(): Metadata {
  return {
    title: 'Privacy Policy | KejaLens',
    description:
      'How KejaLens collects, uses, and protects your personal data under the Data Protection Act 2019. Data controller: KEJALENS ASSET VENTURES (BN-2OS9MPY8).',
    openGraph: {
      title: 'Privacy Policy | KejaLens',
      description:
        'How KejaLens collects, uses, and protects your personal data under the Data Protection Act 2019.',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'data-controller', label: '1. Data Controller' },
  { id: 'data-collected', label: '2. Data We Collect and Why' },
  { id: 'hunter-privacy', label: '3. Property-Hunter Privacy' },
  { id: 'enquiry-sharing', label: '4. Enquiry Information Sharing' },
  { id: 'contact-details', label: '5. Contact Details Handling' },
  { id: 'verification-docs', label: '6. Verification Documents' },
  { id: 'third-party', label: '7. Third-Party Service Providers' },
  { id: 'international-transfers', label: '8. International Transfers' },
  { id: 'retention', label: '9. Data Retention' },
  { id: 'your-rights', label: '10. Your Rights (DPA 2019)' },
  { id: 'exercise-rights', label: '11. How to Exercise Your Rights' },
  { id: 'marketing', label: '12. Marketing Communications' },
  { id: 'no-data-sale', label: '13. No Sale of Personal Data' },
  { id: 'security', label: '14. Security Measures' },
  { id: 'breach', label: '15. Breach Notification' },
  { id: 'complaints', label: '16. Complaints' },
  { id: 'contact', label: '17. Contact' },
];

const otherLegalPages = [
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Property Listing Policy', href: '/property-listing-policy' },
  { label: 'Property Verification Policy', href: '/property-verification-policy' },
  { label: 'Subscription & Refund Policy', href: '/subscription-and-refund-policy' },
];

export default function PrivacyPolicyPage() {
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
            <h1 className="text-white text-4xl sm:text-5xl font-bold mb-4">Privacy Policy</h1>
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
                  Your property-hunter profile — name, phone, email, saved searches, budget,
                  preferences, enquiry history — is <strong>never publicly visible</strong>.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Advertisers only receive your contact details when you explicitly submit an
                  enquiry.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Verification documents are stored encrypted and are never publicly accessible.
                  Only authorised administrators can access them.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>We do not use advertising trackers or sell your data to third parties.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  You have full rights under the <em>Data Protection Act 2019</em> — access,
                  rectification, erasure, restriction, portability, objection, and withdrawal of
                  consent.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  If we experience a breach affecting your data, we notify you and the ODPC within
                  72 hours of becoming aware.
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

              <section id="data-controller">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  1. Data Controller
                </h2>
                {/* LEGAL REVIEW NEEDED: Confirm ODPC data controller registration number and disclose it here once obtained. Required under DPA 2019 s.19. */}
                <p>
                  <strong>{BUSINESS_NAME}</strong> (trading as {TRADING_NAME}, registration number{' '}
                  {BUSINESS_REG_NUMBER}, proprietor {DIRECTOR_NAME}) is the data controller for
                  personal data processed through the KejaLens platform, as defined under the{' '}
                  <em>Data Protection Act 2019</em> (Act No. 24 of 2019) and consistent with the
                  right to privacy under <em>Constitution of Kenya 2010</em>, Article 31.
                </p>
                <p className="mt-2">
                  Registered address: {REGISTERED_ADDRESS}; {PO_BOX}.
                </p>
                <p className="mt-2 text-xs text-gray-500 italic">
                  Note: ODPC Data Controller registration is in progress. This policy will be
                  updated with the registration number once confirmed.
                </p>
              </section>

              <section id="data-collected">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  2. Data We Collect and Why
                </h2>
                {/* LEGAL REVIEW NEEDED: Confirm each lawful basis under DPA 2019 s.30 with a Kenyan data protection advocate. */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#1B5E3B] text-[#1B5E3B]">
                        <th className="text-left py-2 pr-4 font-semibold">Category</th>
                        <th className="text-left py-2 pr-4 font-semibold">Data</th>
                        <th className="text-left py-2 font-semibold">
                          Lawful Basis (DPA 2019 s.30)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Account registration</td>
                        <td className="py-2 pr-4 align-top">
                          Full name, email address, phone number, password hash, roles
                        </td>
                        <td className="py-2 align-top">Contract performance (s.30(a))</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Property listings</td>
                        <td className="py-2 pr-4 align-top">
                          Property address, description, pricing, images, advertiser contact details
                        </td>
                        <td className="py-2 align-top">Contract performance (s.30(a))</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Enquiries and messages</td>
                        <td className="py-2 pr-4 align-top">
                          Message content, sender identity, timestamps
                        </td>
                        <td className="py-2 align-top">Contract performance (s.30(a))</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Verification documents</td>
                        <td className="py-2 pr-4 align-top">
                          National ID, passport, title deed, ownership evidence, EARB certificates
                        </td>
                        <td className="py-2 align-top">
                          Legal obligation and legitimate interests (s.30(c) and (d))
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Usage and analytics</td>
                        <td className="py-2 pr-4 align-top">
                          Pages visited, search queries, feature usage (no advertising trackers
                          deployed)
                        </td>
                        <td className="py-2 align-top">
                          Legitimate interests (s.30(d)) — platform improvement
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Marketing</td>
                        <td className="py-2 pr-4 align-top">
                          Email preferences, marketing opt-in records
                        </td>
                        <td className="py-2 align-top">
                          Consent (s.30(b)) — freely given and withdrawable
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">
                          Saved searches and properties
                        </td>
                        <td className="py-2 pr-4 align-top">
                          Search criteria, saved property IDs, budget preferences
                        </td>
                        <td className="py-2 align-top">
                          Contract performance (s.30(a)) — core platform feature
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Audit and security logs</td>
                        <td className="py-2 pr-4 align-top">
                          Admin actions, login events, verification decisions
                        </td>
                        <td className="py-2 align-top">
                          Legal obligation and legitimate interests (s.30(c) and (d))
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="hunter-privacy">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  3. Property-Hunter Privacy Defaults
                </h2>
                <p>
                  If you use KejaLens as a property hunter (searching for a home to rent, buy, or
                  invest in), your personal data is <strong>private by default</strong>:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Your name, phone number, and email address are never publicly visible.</li>
                  <li>
                    Your saved searches, budget preferences, and search history are private to you.
                  </li>
                  <li>
                    Your enquiry history is never disclosed to other users or publicly indexed.
                  </li>
                  <li>
                    Advertisers receive your contact information only when you explicitly choose to
                    submit an enquiry form for a specific property.
                  </li>
                </ul>
              </section>

              <section id="enquiry-sharing">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  4. Enquiry Information Sharing
                </h2>
                <p>
                  When you submit an enquiry about a property, we share the following with the
                  advertiser:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>Your name (as entered in your account or the enquiry form).</li>
                  <li>Your email address (as entered in the enquiry form).</li>
                  <li>
                    Your phone number, if you choose to include it in the enquiry form or grant
                    access.
                  </li>
                  <li>The message you wrote.</li>
                </ul>
                <p className="mt-2">
                  We do not share your full account profile, search history, budget, or other saved
                  preferences with advertisers.
                </p>
              </section>

              <section id="contact-details">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  5. Contact Details Handling
                </h2>
                <p>
                  <strong>Advertiser phone numbers</strong> are gated behind a subscription
                  entitlement check (PHONE_VISIBILITY). They are displayed only to authenticated
                  users whose account has the relevant entitlement, and are never included in SEO
                  metadata, Open Graph tags, or publicly indexed pages.
                </p>
                <p className="mt-2">
                  <strong>WhatsApp links</strong> are generated from the advertiser&apos;s
                  registered WhatsApp number and are only shown to users with the WHATSAPP
                  entitlement.
                </p>
                <p className="mt-2">
                  <strong>Your own contact details</strong> (as a hunter or authenticated user) are
                  never shown to advertisers except when you actively submit an enquiry.
                </p>
              </section>

              <section id="verification-docs">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  6. Verification Documents
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>All verification documents are stored encrypted at rest.</li>
                  <li>
                    Documents are never publicly accessible — they are viewable only by authorised
                    administrators, logged in a tamper-evident access log.
                  </li>
                  <li>
                    Documents are served only after a malware scan status of CLEAN is confirmed.
                  </li>
                  <li>
                    Documents submitted in support of a rejected verification are retained for 5
                    years to comply with anti-fraud obligations, then securely deleted.
                  </li>
                  <li>
                    Where a fraud investigation is open against an account, documents are preserved
                    until the investigation concludes.
                  </li>
                </ul>
              </section>

              <section id="third-party">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  7. Third-Party Service Providers
                </h2>
                <p>
                  We share data with sub-processors only as necessary to operate the platform. The
                  following providers are currently in use:
                </p>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#1B5E3B] text-[#1B5E3B]">
                        <th className="text-left py-2 pr-4 font-semibold">Provider</th>
                        <th className="text-left py-2 pr-4 font-semibold">Purpose</th>
                        <th className="text-left py-2 font-semibold">Data shared</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Cloudflare</td>
                        <td className="py-2 pr-4 align-top">Hosting, CDN, DDoS protection</td>
                        <td className="py-2 align-top">
                          Web traffic (IP addresses, request metadata)
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Meilisearch</td>
                        <td className="py-2 pr-4 align-top">Property search index</td>
                        <td className="py-2 align-top">
                          Listing data (property details, not user personal data)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <p className="mt-3">
                  No advertising networks, social media trackers, or analytics trackers are
                  currently deployed on the platform. We will update this policy and request fresh
                  consent before deploying any such technologies.
                </p>
                <p className="mt-2">
                  All service providers are bound by data processing agreements and handle data only
                  on our instructions.
                </p>
              </section>

              <section id="international-transfers">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  8. International Transfers
                </h2>
                <p>
                  Cloudflare operates a global network. Data passing through or cached by
                  Cloudflare&apos;s CDN may be processed outside Kenya. Where international
                  transfers occur, we apply safeguards consistent with{' '}
                  <em>Data Protection Act 2019</em> Part IV, including reliance on standard
                  contractual obligations with our service providers.
                </p>
              </section>

              <section id="retention">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  9. Data Retention
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-[#1B5E3B] text-[#1B5E3B]">
                        <th className="text-left py-2 pr-4 font-semibold">Data category</th>
                        <th className="text-left py-2 font-semibold">Retention period</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      <tr>
                        <td className="py-2 pr-4">Account data</td>
                        <td className="py-2">
                          Retained while account is active, then anonymised 2 years after account
                          closure
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Verification documents</td>
                        <td className="py-2">
                          5 years from submission date (anti-fraud compliance), then securely
                          deleted
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Enquiry records</td>
                        <td className="py-2">2 years from enquiry date</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Audit logs</td>
                        <td className="py-2">3 years</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Session data</td>
                        <td className="py-2">Deleted 30 days after session expiry or revocation</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4">Marketing consent records</td>
                        <td className="py-2">
                          Until consent is withdrawn, then 3 years for proof-of-consent records
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="your-rights">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  10. Your Rights Under DPA 2019
                </h2>
                <p className="mb-3">
                  Under the <em>Data Protection Act 2019</em> (ss.26–33), you have the following
                  rights:
                </p>
                <ul className="list-disc pl-5 space-y-2">
                  <li>
                    <strong>Right of access (s.26):</strong> Request a copy of personal data we hold
                    about you.
                  </li>
                  <li>
                    <strong>Right to rectification (s.27):</strong> Request correction of inaccurate
                    or incomplete data.
                  </li>
                  <li>
                    <strong>Right to erasure (s.28):</strong> Request deletion of your data where
                    there is no overriding legal basis for retention.
                  </li>
                  <li>
                    <strong>Right to restriction (s.29):</strong> Request that we restrict
                    processing of your data while a complaint or correction request is pending.
                  </li>
                  <li>
                    <strong>Right to data portability (s.33):</strong> Receive your data in a
                    structured, machine-readable format.
                  </li>
                  <li>
                    <strong>Right to object (s.30):</strong> Object to processing based on
                    legitimate interests.
                  </li>
                  <li>
                    <strong>Right to withdraw consent:</strong> Withdraw any consent you have given
                    at any time, without affecting the lawfulness of prior processing.
                  </li>
                </ul>
              </section>

              <section id="exercise-rights">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  11. How to Exercise Your Rights
                </h2>
                <p>You can submit a data subject request (DSR) by:</p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    Using the DSR form in your account settings at{' '}
                    <a href="/account/privacy" className="text-[#1B5E3B] underline">
                      Account &rsaquo; Privacy
                    </a>
                    .
                  </li>
                  <li>
                    Emailing{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>{' '}
                    with the subject line &ldquo;Data Subject Request&rdquo;.
                  </li>
                </ul>
                <p className="mt-2">
                  We will acknowledge requests within 2 working days and respond within 30 days. We
                  may ask you to verify your identity before processing a request.
                </p>
              </section>

              <section id="marketing">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  12. Marketing Communications
                </h2>
                <p>
                  We send marketing communications only where you have given explicit consent. Your
                  marketing consent is separate from service communications (account notifications,
                  subscription alerts, security alerts) — you cannot opt out of essential service
                  communications while your account is active.
                </p>
                <p className="mt-2">You can withdraw marketing consent at any time by:</p>
                <ul className="list-disc pl-5 space-y-1 mt-1">
                  <li>Clicking the unsubscribe link in any marketing email.</li>
                  <li>
                    Updating your preferences at{' '}
                    <a href="/account/notifications" className="text-[#1B5E3B] underline">
                      Account &rsaquo; Notifications
                    </a>
                    .
                  </li>
                </ul>
              </section>

              <section id="no-data-sale">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  13. No Sale of Personal Data
                </h2>
                <p>
                  <strong>
                    KejaLens does not sell, rent, or trade personal data to any third party.
                  </strong>{' '}
                  Data is shared with sub-processors only as described in section 7, and only to
                  operate the platform.
                </p>
              </section>

              <section id="security">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  14. Security Measures
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>All data in transit is encrypted using TLS (HTTPS).</li>
                  <li>Personal data and verification documents are encrypted at rest.</li>
                  <li>
                    Access to personal data is restricted to authorised personnel on a need-to-know
                    basis, enforced by role-based access controls.
                  </li>
                  <li>
                    Administrative actions on user data and verification records are logged in a
                    tamper-evident audit trail.
                  </li>
                  <li>Passwords are stored as salted hashes and never in plain text.</li>
                  <li>Verification documents are scanned for malware before serving.</li>
                </ul>
              </section>

              <section id="breach">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  15. Breach Notification
                </h2>
                <p>
                  In the event of a personal data breach likely to result in a risk to the rights
                  and freedoms of data subjects, we will:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    Notify the{' '}
                    <a
                      href="https://www.odpc.go.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B5E3B] underline"
                    >
                      Office of the Data Protection Commissioner (ODPC)
                    </a>{' '}
                    within <strong>72 hours</strong> of becoming aware of the breach, in accordance
                    with <em>DPA 2019 s.43</em>.
                  </li>
                  <li>
                    Notify affected individuals without undue delay where the breach is likely to
                    result in a high risk to their rights and freedoms.
                  </li>
                </ul>
              </section>

              <section id="complaints">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  16. Complaints
                </h2>
                <ol className="list-decimal pl-5 space-y-2">
                  <li>
                    <strong>Contact KejaLens first:</strong> Email{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                    . We will acknowledge within 2 working days and respond within 30 days.
                  </li>
                  <li>
                    <strong>Escalate to the ODPC (after 30 days):</strong> If your data protection
                    complaint is unresolved, you may lodge it with the{' '}
                    <a
                      href="https://www.odpc.go.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1B5E3B] underline"
                    >
                      Office of the Data Protection Commissioner (odpc.go.ke)
                    </a>
                    .
                  </li>
                </ol>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  17. Contact
                </h2>
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-gray-900">Data Protection Contact</p>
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
