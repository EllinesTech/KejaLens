import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO, BUSINESS_NAME, REGISTERED_ADDRESS, PO_BOX } from '../../lib/company-info';

export function generateMetadata(): Metadata {
  return {
    title: 'Cookie Policy | KejaLens',
    description:
      'How KejaLens uses cookies and similar technologies. Only strictly necessary cookies are currently deployed — no advertising or analytics trackers.',
    openGraph: {
      title: 'Cookie Policy | KejaLens',
      description:
        'How KejaLens uses cookies. Only strictly necessary cookies are deployed — no advertising or analytics trackers.',
    },
  };
}

const EFFECTIVE_DATE = '23 December 2026';
const LAST_UPDATED = '23 December 2026';
const VERSION = '1.0';

const TOC = [
  { id: 'what-are-cookies', label: '1. What Are Cookies?' },
  { id: 'cookie-inventory', label: '2. Cookie Inventory' },
  { id: 'categories', label: '3. Cookie Categories' },
  { id: 'consent', label: '4. Consent Mechanism' },
  { id: 'manage-preferences', label: '5. Managing Your Preferences' },
  { id: 'browser-controls', label: '6. Browser Controls' },
  { id: 'changes', label: '7. Changes to This Policy' },
  { id: 'contact', label: '8. Contact' },
];

const otherLegalPages = [
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Property Listing Policy', href: '/property-listing-policy' },
  { label: 'Property Verification Policy', href: '/property-verification-policy' },
  { label: 'Subscription & Refund Policy', href: '/subscription-and-refund-policy' },
];

export default function CookiePolicyPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background">
        {/* Hero banner */}
        <div
          className="w-full py-16 px-4"
          style={{
            background: 'linear-gradient(135deg, var(--brand-charcoal) 0%, var(--brand-emerald) 60%, var(--color-primary-hover) 100%)',
          }}
        >
          <div className="mx-auto max-w-4xl">
            <p className="text-brand-gold/70 text-sm font-medium tracking-widest uppercase mb-3">
              Legal
            </p>
            <h1 className="text-white text-4xl sm:text-5xl font-bold mb-4">Cookie Policy</h1>
            <div className="flex flex-wrap gap-4 text-brand-gold/50 text-sm">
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
          <div className="mb-10 rounded-xl border border-primary/20 bg-primary/5 p-6">
            <h2 className="text-primary font-bold text-lg mb-3">Key Points Summary</h2>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li className="flex gap-2">
                <span className="text-primary font-bold shrink-0">→</span>
                <span>
                  KejaLens currently uses <strong>only strictly necessary cookies</strong>. No
                  analytics, advertising, or third-party tracking cookies are deployed.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold shrink-0">→</span>
                <span>
                  Strictly necessary cookies cannot be switched off — they are required for the
                  platform to function (e.g. keeping you logged in).
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold shrink-0">→</span>
                <span>
                  If we ever deploy analytics or advertising cookies, we will update this policy and
                  ask for your fresh consent first.
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold shrink-0">→</span>
                <span>
                  You can manage cookie settings via the Cookie Preferences link in the site footer
                  at any time.
                </span>
              </li>
            </ul>
          </div>

          <div className="lg:grid lg:grid-cols-[260px_1fr] lg:gap-12">
            {/* Sidebar TOC */}
            <aside className="hidden lg:block">
              <div className="sticky top-24 rounded-xl border border-surface bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-4">
                  Contents
                </p>
                <nav>
                  <ul className="space-y-1">
                    {TOC.map((item) => (
                      <li key={item.id}>
                        <a
                          href={`#${item.id}`}
                          className="block text-xs text-ink-secondary hover:text-primary py-1 leading-snug transition-colors"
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
            <article className="space-y-10 text-ink text-sm leading-relaxed">
              {/* Mobile TOC */}
              <div className="lg:hidden mb-8 rounded-xl border border-surface bg-white p-5">
                <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-3">
                  Contents
                </p>
                <ul className="space-y-1 columns-2 gap-4">
                  {TOC.map((item) => (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        className="block text-xs text-ink-secondary hover:text-primary py-0.5 leading-snug break-inside-avoid"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <section id="what-are-cookies">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  1. What Are Cookies?
                </h2>
                <p>
                  Cookies are small text files that a website stores on your device when you visit.
                  They are read back when you return or navigate the site, allowing it to remember
                  information such as your login state.
                </p>
                <p className="mt-2">
                  We also use browser storage mechanisms (such as <code>localStorage</code>) for
                  certain preference records. These are described alongside cookies in the inventory
                  below.
                </p>
              </section>

              <section id="cookie-inventory">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  2. Cookie Inventory
                </h2>
                <p className="mb-3">
                  The following is our complete, audited cookie and storage inventory as of the
                  effective date. No third-party tracking scripts are currently deployed.
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-primary text-primary">
                        <th className="text-left py-2 pr-4 font-semibold">Name</th>
                        <th className="text-left py-2 pr-4 font-semibold">Category</th>
                        <th className="text-left py-2 pr-4 font-semibold">Purpose</th>
                        <th className="text-left py-2 font-semibold">Expiry</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface">
                      <tr>
                        <td className="py-2 pr-4 font-mono text-xs align-top">kejalens_session</td>
                        <td className="py-2 pr-4 align-top">
                          <span className="inline-block rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5 font-medium">
                            Strictly Necessary
                          </span>
                        </td>
                        <td className="py-2 pr-4 align-top">
                          Authenticates your login session. HttpOnly flag prevents JavaScript
                          access. Sent over HTTPS only.
                        </td>
                        <td className="py-2 align-top">24 h inactivity / 14 days absolute</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-mono text-xs align-top">csrf_token</td>
                        <td className="py-2 pr-4 align-top">
                          <span className="inline-block rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5 font-medium">
                            Strictly Necessary
                          </span>
                        </td>
                        <td className="py-2 pr-4 align-top">
                          CSRF protection for state-changing requests. HttpOnly and SameSite=Strict;
                          set by the API domain and paired with the request header the site sends on
                          your behalf when you submit a form.
                        </td>
                        <td className="py-2 align-top">Session duration</td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-mono text-xs align-top">kejalens_consent</td>
                        <td className="py-2 pr-4 align-top">
                          <span className="inline-block rounded-full bg-primary/10 text-primary text-xs px-2 py-0.5 font-medium">
                            Strictly Necessary
                          </span>
                        </td>
                        <td className="py-2 pr-4 align-top">
                          Records your cookie consent preferences so we do not show the banner on
                          every page load. Stored in localStorage — not sent to servers.
                        </td>
                        <td className="py-2 align-top">1 year</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section id="categories">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  3. Cookie Categories
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b-2 border-primary text-primary">
                        <th className="text-left py-2 pr-4 font-semibold">Category</th>
                        <th className="text-left py-2 pr-4 font-semibold">Description</th>
                        <th className="text-left py-2 font-semibold">In use?</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-surface">
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Strictly Necessary</td>
                        <td className="py-2 pr-4 align-top">
                          Required for the site to function. Cannot be switched off. Includes
                          session authentication and consent records.
                        </td>
                        <td className="py-2 align-top">
                          <span className="inline-block rounded-full bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 font-medium">
                            ✓ Active
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Functional</td>
                        <td className="py-2 pr-4 align-top">
                          Remember your preferences (e.g. language, layout). Not required for core
                          functionality.
                        </td>
                        <td className="py-2 align-top">
                          <span className="inline-block rounded-full bg-gray-100 text-gray-600 text-xs px-2 py-0.5 font-medium">
                            Not deployed
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Analytics</td>
                        <td className="py-2 pr-4 align-top">
                          Track how visitors use the site (page views, session duration, clicks).
                        </td>
                        <td className="py-2 align-top">
                          <span className="inline-block rounded-full bg-gray-100 text-gray-600 text-xs px-2 py-0.5 font-medium">
                            Not deployed
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="py-2 pr-4 font-medium align-top">Advertising</td>
                        <td className="py-2 pr-4 align-top">
                          Used to build a profile of your interests and show relevant ads on other
                          sites.
                        </td>
                        <td className="py-2 align-top">
                          <span className="inline-block rounded-full bg-gray-100 text-gray-600 text-xs px-2 py-0.5 font-medium">
                            Not deployed
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* LEGAL REVIEW NEEDED: Update this section and re-trigger consent when analytics or advertising cookies are added. */}
                <p className="mt-3 text-xs text-muted italic">
                  We will update this policy and present a new consent prompt before deploying any
                  functional, analytics, or advertising cookies.
                </p>
              </section>

              <section id="consent">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  4. Consent Mechanism
                </h2>
                <p>
                  On your first visit to KejaLens, a cookie consent banner is displayed. It offers:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-2">
                  <li>
                    <strong>Accept All</strong> — accept all cookie categories (currently only
                    Strictly Necessary are deployed).
                  </li>
                  <li>
                    <strong>Reject Non-Essential</strong> — accept only Strictly Necessary cookies.
                  </li>
                  <li>
                    <strong>Manage Preferences</strong> — toggle individual cookie categories on or
                    off.
                  </li>
                </ul>
                <p className="mt-2">
                  Your choice is recorded in <code>kejalens_consent</code> (see the inventory
                  above). You can change your choice at any time using the Cookie Preferences link
                  in the site footer.
                </p>
                <p className="mt-2">
                  Strictly Necessary cookies do not require consent and cannot be disabled through
                  the consent banner, as they are essential to the platform&apos;s operation.
                </p>
              </section>

              <section id="manage-preferences">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  5. Managing Your Preferences
                </h2>
                <p>
                  You can review and change your cookie preferences at any time by clicking{' '}
                  <strong>Cookie Preferences</strong> in the site footer. Your updated preferences
                  take effect immediately.
                </p>
                <p className="mt-2">
                  Withdrawing consent from a category stops new cookies from that category being
                  set. Existing cookies from that category will be cleared when your session ends or
                  on your next visit.
                </p>
              </section>

              <section id="browser-controls">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  6. Browser Controls
                </h2>
                <p>
                  You can also control cookies through your browser settings. Most browsers allow
                  you to view, delete, and block cookies. Note that blocking strictly necessary
                  cookies will prevent you from logging in and using features that require
                  authentication.
                </p>
                <p className="mt-2">
                  Browser-level instructions are available from the browser developer. Common
                  browsers:
                </p>
                <ul className="list-disc pl-5 space-y-1 mt-1">
                  <li>
                    <a
                      href="https://support.google.com/chrome/answer/95647"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      Google Chrome
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://support.mozilla.org/en-US/kb/clear-cookies-and-site-data-firefox"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      Mozilla Firefox
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://support.apple.com/en-gb/guide/safari/sfri11471/mac"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      Apple Safari
                    </a>
                  </li>
                </ul>
              </section>

              <section id="changes">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  7. Changes to This Policy
                </h2>
                <p>
                  We update this policy whenever we add, change, or remove cookies. When material
                  changes are made — such as the introduction of new cookie categories — a new
                  consent prompt will be displayed to all users.
                </p>
              </section>

              <section id="contact">
                <h2 className="text-xl font-bold text-primary border-l-4 border-primary pl-4 mb-4">
                  8. Contact
                </h2>
                <div className="rounded-xl border border-[#C4622D]/30 bg-orange-50 p-6 space-y-2">
                  <p className="font-semibold text-ink">Cookie and Privacy Contact</p>
                  <p className="text-ink-secondary">{BUSINESS_NAME}</p>
                  <p className="text-ink-secondary">{REGISTERED_ADDRESS}</p>
                  <p className="text-ink-secondary">{PO_BOX}</p>
                  <p className="text-ink-secondary">
                    Email:{' '}
                    <a
                      href={`mailto:${COMPANY_INFO.emails.support}`}
                      className="text-primary underline"
                    >
                      {COMPANY_INFO.emails.support}
                    </a>
                  </p>
                  <p className="mt-3 text-muted text-xs">
                    For unresolved data or cookie concerns, you may also contact the{' '}
                    <a
                      href="https://www.odpc.go.ke"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary underline"
                    >
                      Office of the Data Protection Commissioner (ODPC)
                    </a>
                    .
                  </p>
                </div>
              </section>

              {/* Other legal pages */}
              <div className="border-t border-surface pt-8">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted mb-3">
                  Other Legal Pages
                </p>
                <div className="flex flex-wrap gap-2">
                  {otherLegalPages.map((p) => (
                    <a
                      key={p.href}
                      href={p.href}
                      className="text-xs rounded-full border border-primary text-primary px-3 py-1.5 hover:bg-primary hover:text-white transition-colors"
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
