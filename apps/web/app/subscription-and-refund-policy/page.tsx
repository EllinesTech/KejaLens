import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO, BUSINESS_NAME, REGISTERED_ADDRESS, PO_BOX } from '../../lib/company-info';
import { fetchPackages, type SubscriptionPackage } from '../../lib/packages';

export function generateMetadata(): Metadata {
  return {
    title: 'Subscription and Refund Policy | KejaLens',
    description:
      'Subscription packages, payment terms, listing expiry, cancellation, and refund policy for KejaLens property advertisers.',
    openGraph: {
      title: 'Subscription and Refund Policy | KejaLens',
      description:
        'KejaLens subscription packages, pricing, listing expiry, and refund eligibility.',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'packages', label: '1. Subscription Packages' },
  { id: 'entitlements', label: '2. Contact Entitlements' },
  { id: 'listing-expiry', label: '3. Listing Duration and Expiry' },
  { id: 'renewal', label: '4. Renewals' },
  { id: 'cancellation', label: '5. Cancellation' },
  { id: 'refunds', label: '6. Refund Eligibility' },
  { id: 'payment-failures', label: '7. Payment Failures' },
  { id: 'package-changes', label: '8. Changes to Packages' },
  { id: 'disputes', label: '9. Disputes' },
  { id: 'complaints', label: '10. Complaints and Escalation' },
  { id: 'contact', label: '11. Contact' },
];

const otherLegalPages = [
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Property Listing Policy', href: '/property-listing-policy' },
  { label: 'Property Verification Policy', href: '/property-verification-policy' },
];

function PackagesTable({ packages }: { packages: SubscriptionPackage[] }) {
  if (packages.length === 0) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
        Package information is temporarily unavailable. Contact{' '}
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
          <tr className="border-b-2 border-[#1B5E3B] text-[#1B5E3B]">
            <th className="text-left py-2 pr-4 font-semibold">Package</th>
            <th className="text-left py-2 pr-4 font-semibold">Listings</th>
            <th className="text-left py-2 pr-4 font-semibold">Duration</th>
            <th className="text-left py-2 pr-4 font-semibold">Featured</th>
            <th className="text-left py-2 pr-4 font-semibold">Price (KES)</th>
            <th className="text-left py-2 font-semibold">Contact features</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {packages.map((pkg) => (
            <tr key={pkg.id}>
              <td className="py-2 pr-4 font-semibold text-gray-900 align-top">{pkg.name}</td>
              <td className="py-2 pr-4 align-top">{pkg.listingQuota}</td>
              <td className="py-2 pr-4 align-top">{pkg.listingDurationDays} days</td>
              <td className="py-2 pr-4 align-top">{pkg.featuredListings}</td>
              <td className="py-2 pr-4 align-top font-medium">
                {Number(pkg.priceKes) === 0 ? (
                  <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 font-semibold">
                    Free
                  </span>
                ) : (
                  `KES ${Number(pkg.priceKes).toLocaleString()}`
                )}
              </td>
              <td className="py-2 align-top">
                <div className="flex flex-wrap gap-1">
                  {pkg.entitlements.map((e) => (
                    <span
                      key={e}
                      className="inline-block rounded-full bg-gray-100 text-gray-700 text-xs px-2 py-0.5"
                    >
                      {e}
                    </span>
                  ))}
                </div>
              </td>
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
              Subscription and Refund Policy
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
                  Subscriptions do not auto-renew. When your subscription period ends, listings move
                  to Paused until a new subscription is activated.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  Refunds are considered within <strong>7 days of purchase</strong> if the listing
                  has not been published. No refund is available after a listing has been made
                  publicly visible.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  All prices are in Kenyan Shillings (KES). Payment must be made in full before a
                  subscription is activated.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#1B5E3B] font-bold shrink-0">→</span>
                <span>
                  If we reduce features in a package, we will give 30 days&apos; notice. Feature
                  additions take effect immediately.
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

              <section id="packages">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  1. Subscription Packages
                </h2>
                <p className="mb-4">
                  The table below shows all currently active subscription packages. Prices are in
                  Kenyan Shillings (KES). The table is generated from live data; contact us if you
                  cannot see pricing.
                </p>
                <PackagesTable packages={packages} />
              </section>

              <section id="entitlements">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  2. Contact Entitlements
                </h2>
                <p className="mb-3">
                  Contact entitlements determine how property hunters can reach you from your
                  listing:
                </p>
                <div className="space-y-2">
                  {[
                    {
                      key: 'ENQUIRY_FORM',
                      label: 'Enquiry Form',
                      desc: 'Property hunters can send you a message via the in-platform enquiry form. You receive the message and their contact details by email.',
                    },
                    {
                      key: 'EMAIL_CONTACT',
                      label: 'Email Contact',
                      desc: 'Your contact email address is shared with authenticated users who request it from your listing.',
                    },
                    {
                      key: 'PHONE_VISIBILITY',
                      label: 'Phone Visibility',
                      desc: 'Your contact phone number is visible to authenticated users. The number is never publicly indexed.',
                    },
                    {
                      key: 'PHONE_CALL',
                      label: 'Phone Call',
                      desc: 'A click-to-call link is generated from your registered phone number, allowing one-tap calling from mobile devices.',
                    },
                    {
                      key: 'WHATSAPP',
                      label: 'WhatsApp',
                      desc: 'A WhatsApp deep-link is generated from your registered WhatsApp number, opening a chat directly with you.',
                    },
                  ].map((e) => (
                    <div
                      key={e.key}
                      className="flex gap-3 p-3 rounded-lg border border-gray-200 bg-white"
                    >
                      <span className="inline-block rounded-full bg-gray-100 text-gray-700 text-xs px-2 py-0.5 h-fit mt-0.5 shrink-0 font-mono">
                        {e.key}
                      </span>
                      <div>
                        <p className="font-semibold text-gray-900">{e.label}</p>
                        <p className="text-gray-600 text-xs mt-0.5">{e.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section id="listing-expiry">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  3. Listing Duration and Expiry
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    Each listing remains active for the number of days specified in your
                    subscription package (<code>listingDurationDays</code>), starting from the date
                    it is published.
                  </li>
                  <li>
                    When a listing reaches its expiry date, it automatically moves to{' '}
                    <strong>PAUSED</strong> status. It is no longer publicly visible but is not
                    deleted.
                  </li>
                  <li>
                    Listings are not automatically renewed. You must activate a new subscription to
                    republish a paused listing.
                  </li>
                  <li>
                    Your subscription quota counts only PUBLISHED and PENDING_REVIEW listings toward
                    your limit. Paused or draft listings do not count against the quota.
                  </li>
                </ul>
              </section>

              <section id="renewal">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  4. Renewals
                </h2>
                <p>
                  KejaLens does not currently operate automatic subscription renewal. You will
                  receive a reminder email <strong>7 days before</strong> your subscription and
                  listing expiry dates. To continue advertising, activate a new subscription from
                  your account dashboard.
                </p>
              </section>

              <section id="cancellation">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  5. Cancellation
                </h2>
                <p>
                  Because subscriptions do not auto-renew, there is no ongoing charge to cancel.
                  Your subscription period runs to its end date and no further payment is taken.
                </p>
                <p className="mt-2">
                  If you wish to deactivate your account or stop your listings from appearing before
                  the subscription period ends, contact{' '}
                  <a
                    href={`mailto:${COMPANY_INFO.emails.support}`}
                    className="text-[#1B5E3B] underline"
                  >
                    {COMPANY_INFO.emails.support}
                  </a>
                  . We can pause or remove your listings on request. This does not entitle you to a
                  refund of any unused period unless you meet the refund eligibility criteria below.
                </p>
              </section>

              <section id="refunds">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  6. Refund Eligibility
                </h2>
                <p>Refunds are considered on the following basis:</p>
                <div className="mt-3 space-y-3">
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                    <p className="font-semibold text-emerald-800">Eligible for refund</p>
                    <p className="text-sm text-gray-700 mt-1">
                      You may request a refund within <strong>7 days of purchase</strong> if none of
                      your listings under that subscription have been published and made publicly
                      visible on the platform.
                    </p>
                  </div>
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                    <p className="font-semibold text-red-800">Not eligible for refund</p>
                    <ul className="text-sm text-gray-700 mt-1 list-disc pl-5 space-y-1">
                      <li>
                        Any listing under the subscription has been published (even if subsequently
                        paused or removed).
                      </li>
                      <li>The refund request is submitted more than 7 days after purchase.</li>
                      <li>The subscription was obtained as part of a promotion or at no charge.</li>
                    </ul>
                  </div>
                </div>
                <p className="mt-3">
                  To request a refund, email{' '}
                  <a
                    href={`mailto:${COMPANY_INFO.emails.support}`}
                    className="text-[#1B5E3B] underline"
                  >
                    {COMPANY_INFO.emails.support}
                  </a>{' '}
                  with the subject line &ldquo;Refund Request&rdquo; and your account email and
                  payment reference.
                </p>
                {/* LEGAL REVIEW NEEDED: Confirm refund policy is consistent with Consumer Protection Act 2012 (Act No. 46 of 2012) obligations for digital services. */}
              </section>

              <section id="payment-failures">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  7. Payment Failures
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>If a payment fails, your subscription will not be activated or renewed.</li>
                  <li>
                    Listings that depend on the failed subscription will remain in their current
                    state (PAUSED or DRAFT) until payment is successfully resolved.
                  </li>
                  <li>
                    Contact{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-[#1B5E3B] underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>{' '}
                    if you experience a payment issue.
                  </li>
                </ul>
              </section>

              <section id="package-changes">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  8. Changes to Packages
                </h2>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Feature reductions:</strong> If we reduce the features or listing quota
                    in any package, we will provide at least <strong>30 days&apos; notice</strong>{' '}
                    before the change takes effect. Existing active subscriptions will not be
                    downgraded during their current term.
                  </li>
                  <li>
                    <strong>Feature additions:</strong> New entitlements or increased quotas added
                    to a package take effect immediately for all current subscribers on that
                    package.
                  </li>
                  <li>
                    <strong>Price changes:</strong> Price changes apply to new subscriptions only.
                    At least 30 days&apos; notice will be given for price increases.
                  </li>
                </ul>
              </section>

              <section id="disputes">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  9. Disputes
                </h2>
                <p>
                  Subscription and billing disputes should be raised using the complaints process
                  described in the{' '}
                  <a href="/terms-and-conditions#complaints" className="text-[#1B5E3B] underline">
                    Terms and Conditions
                  </a>
                  . We aim to resolve billing disputes within 14 working days.
                </p>
              </section>

              <section id="complaints">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  10. Complaints and Escalation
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
                    . We acknowledge within 2 working days and aim to resolve within 30 days.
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
                    or seek redress in the appropriate Kenyan court.
                  </li>
                </ol>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-[#1B5E3B] border-l-4 border-[#1B5E3B] pl-4 mb-4">
                  11. Contact
                </h2>
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-gray-900">Billing and Subscription Contact</p>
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
