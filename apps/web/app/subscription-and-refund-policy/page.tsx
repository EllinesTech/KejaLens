import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';
import { fetchPackages, type SubscriptionPackage } from '../../lib/packages';

export const metadata: Metadata = {
  title: 'Subscription and Refund Policy | KejaLens',
  description: 'Subscription packages, payment terms, and refund policy for KejaLens advertisers.',
  openGraph: {
    title: 'Subscription and Refund Policy | KejaLens',
    description: 'Subscription packages, payment terms, and refund policy for KejaLens advertisers.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

function PackagesTable({ packages }: { packages: SubscriptionPackage[] }) {
  if (packages.length === 0) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
        Package information is temporarily unavailable. Please check back later or contact{' '}
        <a href={`mailto:${COMPANY_INFO.emails.support}`} className="underline">
          {COMPANY_INFO.emails.support}
        </a>{' '}
        for current pricing.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr className="border-b border-gray-200">
            <th className="text-left py-2 pr-4 font-medium">Package</th>
            <th className="text-left py-2 pr-4 font-medium">Listings</th>
            <th className="text-left py-2 pr-4 font-medium">Duration</th>
            <th className="text-left py-2 pr-4 font-medium">Price (KES)</th>
            <th className="text-left py-2 font-medium">Contact Features</th>
          </tr>
        </thead>
        <tbody>
          {packages.map((pkg) => (
            <tr key={pkg.id} className="border-b border-gray-100">
              <td className="py-2 pr-4 font-medium">{pkg.name}</td>
              <td className="py-2 pr-4">{pkg.listingQuota}</td>
              <td className="py-2 pr-4">{pkg.listingDurationDays} days</td>
              <td className="py-2 pr-4">
                {Number(pkg.priceKes) === 0 ? 'Free' : Number(pkg.priceKes).toLocaleString()}
              </td>
              <td className="py-2">{pkg.entitlements.join(', ')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function SubscriptionAndRefundPolicyPage() {
  const packages = await fetchPackages();

  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Subscription and Refund Policy</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. Subscription Packages</h2>
            <PackagesTable packages={packages} />

            <h2>2. Listing Duration</h2>
            <p>
              Each listing remains active for the number of days specified in your package, starting
              from the date it is published. Listings are automatically set to Paused on expiry;
              they are not automatically renewed.
            </p>

            <h2>3. Contact Entitlements</h2>
            <ul>
              <li><strong>ENQUIRY_FORM:</strong> Prospective tenants/buyers can contact you via an in-platform form.</li>
              <li><strong>EMAIL_CONTACT:</strong> Your contact email is shared with enquirers.</li>
              <li><strong>PHONE_VISIBILITY:</strong> Logged-in users can see your contact phone number.</li>
              <li><strong>PHONE_CALL:</strong> A click-to-call link is generated from your phone number.</li>
              <li><strong>WHATSAPP:</strong> A WhatsApp deeplink is generated from your WhatsApp number.</li>
            </ul>

            <h2>4. Renewals and Expiry</h2>
            <p>
              Subscriptions do not auto-renew. You will receive an email reminder 7 days before
              expiry. After expiry, listings are paused until a new subscription is activated.
            </p>

            <h2>5. Cancellation</h2>
            <p>
              You may request cancellation of a subscription at any time by contacting{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>
              . Cancellation stops any future charges but does not shorten the current active
              period.
            </p>

            <h2>6. Refund Eligibility</h2>
            <p>
              Refunds are considered on a case-by-case basis for unused subscription periods. To
              request a refund, email{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>{' '}
              within 7 days of payment. Refunds are not available for packages where listings have
              been published.
            </p>

            <h2>7. Payment Failures</h2>
            <p>
              If a payment fails, your subscription will not be activated or renewed. Listings will
              remain in their current state until payment is resolved.
            </p>

            <h2>8. Disputes</h2>
            <p>
              Subscription disputes should be raised by email to{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>. We aim to resolve disputes within 14 days.
            </p>

            <h2>9. Changes to Package Features</h2>
            <p>
              We reserve the right to modify package features and pricing. Existing active
              subscriptions will not be changed during their current term. New terms apply to
              renewals.
            </p>

            <h2>10. Contact</h2>
            <p>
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
