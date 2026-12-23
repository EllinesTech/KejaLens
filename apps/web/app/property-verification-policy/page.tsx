import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Property Verification Policy | KejaLens',
  description: 'How KejaLens verifies property ownership and advertiser identity.',
  openGraph: {
    title: 'Property Verification Policy | KejaLens',
    description: 'How KejaLens verifies property ownership and advertiser identity.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

export default function PropertyVerificationPolicyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Property Verification Policy</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. Verification Levels and Badges</h2>
            <p>
              KejaLens operates a multi-level verification programme. A verification badge is only
              displayed when a formal verification check has been completed and recorded in our
              system — it is never displayed based on self-declaration alone.
            </p>
            <ul>
              <li>
                <strong>Identity Verified:</strong> The advertiser&apos;s identity has been
                confirmed against a government-issued document.
              </li>
              <li>
                <strong>Ownership Verified:</strong> The advertiser has provided evidence of
                ownership or authority consistent with the{' '}
                <em>Land Registration Act 2012</em>.
              </li>
              <li>
                <strong>Authority Verified:</strong> Where the advertiser is acting as an agent,
                they have provided evidence of a valid instruction from the property owner.
              </li>
              <li>
                <strong>Professional Verified:</strong> Estate agents have provided evidence of
                registration consistent with the{' '}
                {/* FLAGGED FOR LEGAL REVIEW: confirm EARB registration requirements */}
                <em>Estate Agents Act Cap 533</em> and the Estate Agents Registration Board (EARB).
              </li>
            </ul>

            <h2>2. How to Submit Verification</h2>
            <p>
              Log in, go to{' '}
              <a href="/account/verification" className="text-emerald-700 underline">
                Account &rsaquo; Verification
              </a>
              , and upload the required documents. Documents are stored encrypted and accessed only
              by authorised administrators.
            </p>

            <h2>3. Document Requirements</h2>
            <ul>
              <li>
                <strong>Identity:</strong> National Identity Card or Passport (clear scan or
                photo; all four corners visible).
              </li>
              <li>
                <strong>Ownership:</strong> Copy of Title Deed or Land Sale Agreement.
              </li>
              <li>
                <strong>Authority:</strong> Signed letter of instruction from the property owner,
                plus owner&apos;s identity document.
              </li>
              <li>
                <strong>Professional:</strong> EARB registration certificate.
              </li>
            </ul>

            <h2>4. Review Process</h2>
            <p>
              Our administrators review submitted documents within 5 business days. We may request
              additional documents or clarification. Verification decisions are communicated by
              email and visible in your account.
            </p>

            <h2>5. Expiry and Renewal</h2>
            <p>
              Verification badges expire after 12 months and must be renewed. You will receive a
              reminder email 30 days before expiry.
            </p>

            <h2>6. Reporting Suspected Fraud</h2>
            <p>
              If you suspect a property or advertiser is fraudulent, use the &ldquo;Report
              Property&rdquo; button or email{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>. We investigate all reports and preserve evidence in accordance with our legal
              obligations.
            </p>

            <h2>7. Evidence Preservation</h2>
            <p>
              Where a fraud report is open against a property or user, we will not delete listing
              or account data until the investigation is resolved, in compliance with our
              obligations under applicable Kenyan law.
            </p>

            <h2>8. Complaints</h2>
            <p>
              To appeal a verification decision or raise a concern, email{' '}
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
