import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Privacy Policy | KejaLens',
  description: 'How KejaLens collects, uses, and protects your personal data under the Data Protection Act 2019.',
  openGraph: {
    title: 'Privacy Policy | KejaLens',
    description: 'How KejaLens collects, uses, and protects your personal data under the Data Protection Act 2019.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

export default function PrivacyPolicyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Privacy Policy</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. Data Controller</h2>
            <p>
              {/* FLAGGED FOR LEGAL REVIEW: confirm ODPC controller registration before publication */}
              {COMPANY_INFO.legalName} (&ldquo;KejaLens&rdquo;, &ldquo;we&rdquo;) is the data
              controller under the <em>Data Protection Act 2019</em> (Act No. 24 of 2019) and the{' '}
              <em>Constitution of Kenya 2010</em> Article 31.
            </p>

            <h2>2. Data We Collect and Why</h2>
            <ul>
              <li>
                <strong>Account registration:</strong> Name, email, phone number. Lawful basis:
                contract performance (DPA 2019 s.30(a)).
              </li>
              <li>
                <strong>Property listings:</strong> Property address, images, pricing, description.
                Lawful basis: contract performance.
              </li>
              <li>
                <strong>Enquiries and messages:</strong> Content of messages sent between users.
                Lawful basis: contract performance.
              </li>
              <li>
                <strong>Verification documents:</strong> Identity and ownership documents. Lawful
                basis: legal obligation and legitimate interests. Stored encrypted; accessible only
                to authorised administrators.
              </li>
              <li>
                <strong>Usage data:</strong> Pages visited, search queries. Lawful basis:
                legitimate interests.
              </li>
              <li>
                <strong>Marketing:</strong> Email preferences. Lawful basis: consent (DPA 2019
                s.30(b)). You may withdraw consent at any time.
              </li>
            </ul>
            {/* FLAGGED FOR LEGAL REVIEW: confirm lawful basis for each processing activity */}

            <h2>3. Property-Hunter Privacy Defaults</h2>
            <p>
              If you are searching or enquiring about properties, your personal details (name,
              phone, email, saved searches, budgets, preferences, and enquiry history) are{' '}
              <strong>never publicly visible</strong>. Advertisers receive your contact information
              only when you explicitly submit an enquiry form. We never sell personal data.
            </p>

            <h2>4. Phone and Email Handling</h2>
            <p>
              Advertiser phone numbers are gated behind an entitlement check and displayed only to
              authenticated users whose account subscription grants the PHONE_VISIBILITY
              entitlement. Phone numbers are never included in SEO metadata, Open Graph tags, or
              publicly indexed pages.
            </p>

            <h2>5. Service Providers</h2>
            <p>
              We share data with sub-processors only as necessary to operate the platform:
              cloud hosting (Cloudflare), database infrastructure, email delivery. All processors
              are contractually bound to handle data securely and only on our instructions.
            </p>

            <h2>6. International Transfers</h2>
            <p>
              Data may be processed outside Kenya. Where this occurs, we apply appropriate
              safeguards consistent with DPA 2019 Part IV.
            </p>

            <h2>7. Retention</h2>
            <ul>
              <li>Account data: retained while the account is active, anonymised 30 days after a completed deletion request.</li>
              <li>Verification documents: deleted 180 days after a rejection or expiry decision.</li>
              <li>Audit logs: retained 2 years.</li>
              <li>Sessions: expired sessions purged after 30 days.</li>
            </ul>

            <h2>8. Account Closure and Deletion</h2>
            <p>
              You may request deletion of your account at{' '}
              <a href="/account/privacy" className="text-emerald-700 underline">
                Account &rsaquo; Privacy
              </a>. We will process deletion requests within 30 days. Some data may be retained to
              comply with legal obligations.
            </p>

            <h2>9. Your Rights (DPA 2019 ss.26–33)</h2>
            <ul>
              <li>Right of access to your personal data.</li>
              <li>Right to correction of inaccurate data.</li>
              <li>Right to erasure (&ldquo;right to be forgotten&rdquo;).</li>
              <li>Right to object to processing.</li>
              <li>Right to withdraw consent at any time.</li>
            </ul>
            <p>
              To exercise your rights, email{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>.
            </p>

            <h2>10. Complaints</h2>
            <p>
              If you are dissatisfied with our handling of your data, you may first complain to us
              at{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>. If unresolved, you may lodge a complaint with the{' '}
              <a
                href="https://www.odpc.go.ke"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-700 underline"
              >
                Office of the Data Protection Commissioner (ODPC)
              </a>
              .
            </p>

            <h2>11. Security and Breach Notification</h2>
            <p>
              We use industry-standard measures including encryption at rest, TLS in transit, and
              access controls. In the event of a data breach likely to result in risk to data
              subjects, we will notify the ODPC within 72 hours where required, and affected
              individuals without undue delay.
            </p>

            <h2>12. Contact</h2>
            <p>
              Data Protection queries:{' '}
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
