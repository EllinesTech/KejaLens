import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Terms and Conditions | KejaLens',
  description: 'Terms and Conditions governing use of the KejaLens property marketplace.',
  openGraph: {
    title: 'Terms and Conditions | KejaLens',
    description: 'Terms and Conditions governing use of the KejaLens property marketplace.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

export default function TermsAndConditionsPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Terms and Conditions</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. Operating Entity</h2>
            <p>
              {COMPANY_INFO.tradingName} (&ldquo;KejaLens&rdquo;, &ldquo;we&rdquo;,
              &ldquo;us&rdquo;) is operated by{' '}
              {/* FLAGGED FOR LEGAL REVIEW: confirm legal entity details before publication */}
              <strong>{COMPANY_INFO.legalName}</strong>, registration number{' '}
              <strong>{COMPANY_INFO.registrationNumber}</strong>, registered address{' '}
              <strong>{COMPANY_INFO.registeredAddress}</strong>.
            </p>

            <h2>2. The Marketplace</h2>
            <p>
              KejaLens is an online marketplace that enables property owners, estate agents, and
              agencies to advertise properties for rent, sale, or development to prospective
              tenants and buyers in Kenya. KejaLens is a platform intermediary — we are not a party
              to any property transaction, tenancy agreement, or sale contract.
            </p>
            {/* FLAGGED FOR LEGAL REVIEW: confirm platform vs regulated estate agency role per Estate Agents Act Cap 533 */}

            <h2>3. Account Eligibility</h2>
            <p>
              You must be at least 18 years of age and legally capable of entering contracts under
              Kenyan law to create an account. By registering, you confirm you meet these
              requirements.
            </p>

            <h2>4. User Responsibilities</h2>
            <ul>
              <li>Provide accurate registration information and keep it current.</li>
              <li>Keep your password confidential and notify us immediately of unauthorised access.</li>
              <li>Use the platform only for lawful purposes consistent with Kenyan law.</li>
              <li>Not impersonate any person or entity.</li>
            </ul>

            <h2>5. Advertiser Obligations</h2>
            <ul>
              <li>
                <strong>Accuracy:</strong> All listing information must be truthful, accurate, and
                not misleading.
              </li>
              <li>
                <strong>Authentic photographs:</strong> Images must accurately represent the
                advertised property.
              </li>
              <li>
                <strong>Ownership or authority:</strong> You must own the property or have the
                lawful authority to let or sell it. Where acting as an agent, you must hold a valid
                instruction from the property owner.
              </li>
              <li>
                <strong>Availability:</strong> Update or remove listings promptly when a property
                is let, sold, or withdrawn.
              </li>
            </ul>

            <h2>6. Prohibited Conduct</h2>
            <ul>
              <li>Posting fake, duplicate, or misleading listings.</li>
              <li>Collecting deposits or payments before the legitimate exchange of contracts.</li>
              <li>Impersonating property owners, agents, or KejaLens staff.</li>
              <li>Using automated tools or bots to scrape or interact with the platform without permission.</li>
              <li>Engaging in any conduct that violates the{' '}
                <em>Computer Misuse and Cybercrimes Act 2018</em> or the{' '}
                <em>Consumer Protection Act 2012</em>.</li>
            </ul>

            <h2>7. Intellectual Property</h2>
            <p>
              The KejaLens brand, design, and proprietary technology are owned by{' '}
              {COMPANY_INFO.legalName}. User-generated content (listings, images) remains the
              intellectual property of its author; by posting you grant KejaLens a non-exclusive,
              royalty-free licence to display and promote it on the platform.
            </p>

            <h2>8. Subscription Packages, Payments, and Refunds</h2>
            <p>
              Subscription packages, pricing, listing durations, and entitlements are described in
              our{' '}
              <a href="/subscription-and-refund-policy" className="text-emerald-700 underline">
                Subscription and Refund Policy
              </a>
              . Payments are processed in Kenyan Shillings (KES). We reserve the right to change
              package pricing with 30 days&apos; notice.
            </p>

            <h2>9. Suspension and Termination</h2>
            <p>
              We may suspend or terminate accounts that breach these Terms, without prior notice
              where the breach poses a risk to other users or to the integrity of the platform.
              Appeal procedures are set out in the complaints section below.
            </p>

            <h2>10. Limitation of Liability</h2>
            <p>
              To the extent permitted by the <em>Consumer Protection Act 2012</em> (Act No. 46 of
              2012), KejaLens is not liable for: loss arising from inaccurate listing information
              provided by third-party advertisers; loss of profits; or indirect or consequential
              damages. Nothing in these Terms limits liability for death or personal injury caused
              by our negligence.
            </p>
            {/* FLAGGED FOR LEGAL REVIEW: confirm limitation of liability clauses are enforceable under Kenyan consumer law */}

            <h2>11. Governing Law</h2>
            <p>
              These Terms are governed by the laws of Kenya. Disputes shall be subject to the
              exclusive jurisdiction of the Kenyan courts.
            </p>

            <h2>12. Changes to These Terms</h2>
            <p>
              We may update these Terms. Material changes will be notified by email or by a
              prominent notice on the platform. Continued use after the effective date of a change
              constitutes acceptance.
            </p>

            <h2>13. Complaints and Dispute Resolution</h2>
            <p>
              To raise a complaint, email{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>. We aim to acknowledge complaints within 2 working days and resolve them within
              14 days. If you remain dissatisfied, you may refer your complaint to the{' '}
              <a
                href="https://consumerprotection.or.ke"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 underline"
              >
                Consumer Federation of Kenya
              </a>{' '}
              or seek redress in the appropriate Kenyan court.
            </p>

            <h2>14. Contact</h2>
            <p>
              {COMPANY_INFO.legalName}
              <br />
              {COMPANY_INFO.registeredAddress}
              <br />
              Email:{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
