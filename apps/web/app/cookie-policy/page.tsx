import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Cookie Policy | KejaLens',
  description: 'How KejaLens uses cookies and similar technologies.',
  openGraph: {
    title: 'Cookie Policy | KejaLens',
    description: 'How KejaLens uses cookies and similar technologies.',
  },
};

const EFFECTIVE_DATE = '1 January 2025';
const LAST_UPDATED = '22 December 2024';

export default function CookiePolicyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-16">
          <h1 className="font-serif text-3xl text-ink mb-2">Cookie Policy</h1>
          <p className="text-sm text-ink-secondary mb-1">Effective: {EFFECTIVE_DATE}</p>
          <p className="text-sm text-ink-secondary mb-8">Last updated: {LAST_UPDATED}</p>

          <div className="prose prose-sm max-w-none text-ink">

            <h2>1. What Are Cookies?</h2>
            <p>
              Cookies are small text files stored on your device when you visit a website. We also
              use similar technologies such as service worker cache.
            </p>

            <h2>2. Cookies We Use</h2>
            <p>
              The following is our current, audited cookie inventory. No third-party tracking
              scripts are currently deployed.
            </p>

            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 pr-4 font-medium">Cookie</th>
                  <th className="text-left py-2 pr-4 font-medium">Category</th>
                  <th className="text-left py-2 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100">
                  <td className="py-2 pr-4 font-mono text-xs">kejalens_session</td>
                  <td className="py-2 pr-4">Strictly Necessary</td>
                  <td className="py-2">
                    Authenticates your login session. HttpOnly, never accessible to JavaScript.
                    Expires after 24 hours of inactivity or 14 days absolute.
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 pr-4 font-mono text-xs">Service Worker Cache</td>
                  <td className="py-2 pr-4">Strictly Necessary</td>
                  <td className="py-2">
                    Caches static assets for faster loading and offline support. Contains no
                    personal data.
                  </td>
                </tr>
                <tr className="border-b border-gray-100">
                  <td className="py-2 pr-4 font-mono text-xs">kl_consent_v1</td>
                  <td className="py-2 pr-4">Strictly Necessary</td>
                  <td className="py-2">
                    Stores your cookie consent preferences in localStorage. Not sent to servers.
                  </td>
                </tr>
              </tbody>
            </table>

            <h2>3. Analytics and Advertising</h2>
            <p>
              No analytics or advertising cookies are currently deployed on this website.{' '}
              {/* FLAGGED FOR LEGAL REVIEW: update this section when analytics scripts are added */}
              We will update this policy and request fresh consent before deploying any such
              scripts.
            </p>

            <h2>4. Managing Your Cookie Preferences</h2>
            <p>
              You can change your preferences at any time using our{' '}
              <a href="#cookie-preferences" className="text-emerald-700 underline">
                Cookie Preferences
              </a>{' '}
              panel. You can also control cookies through your browser settings; note that blocking
              strictly necessary cookies will prevent you from logging in.
            </p>

            <h2>5. Changes to This Policy</h2>
            <p>
              We will update this policy when we add new cookies. Material changes will trigger a
              new consent prompt.
            </p>

            <h2>6. Complaints</h2>
            <p>
              Contact us at{' '}
              <a href={`mailto:${COMPANY_INFO.emails.support}`} className="text-emerald-700 underline">
                {COMPANY_INFO.emails.support}
              </a>. For unresolved concerns, contact the{' '}
              <a href="https://www.odpc.go.ke" target="_blank" rel="noopener noreferrer" className="text-emerald-700 underline">
                ODPC
              </a>.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
