import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Safety Tips | KejaLens Help Centre',
  description: 'Protect yourself from property scams and fraudulent listings on KejaLens.',
};

const redFlags = [
  'Price is significantly below comparable listings in the same area',
  'Landlord or agent requests money before you have viewed the property in person',
  'Payment requested via mobile money only with no written agreement',
  'Listing photos look copied from another website or do not match the described location',
  'Agent cannot produce a title deed, lease agreement, or company registration',
  'You are rushed to pay a deposit "before another buyer takes it"',
];

export default function SafetyTipsPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 py-12">
        <Link
          href="/help"
          className="inline-flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Help Centre
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Safety Tips</h1>

        <div className="space-y-6 text-gray-700">
          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">Always view before you pay</h2>
            <p>
              Visit the property in person before paying any deposit. If viewing in person is not possible, insist on a live video call walkthrough with the agent present in the actual property.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">Verify the agent</h2>
            <p>
              Look for the verified shield badge on the agent's profile. Ask for their EARB registration number and check it on the <span className="font-medium">Estate Agents Registration Board of Kenya</span> website.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">Get everything in writing</h2>
            <p>
              Any agreement — viewing, offer, tenancy, or sale — must be in a signed written document. Mobile money receipts alone are not legally binding contracts for property transactions.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0" />
              <h2 className="text-lg font-semibold text-gray-800">Red flags to watch for</h2>
            </div>
            <ul className="space-y-2">
              {redFlags.map((flag) => (
                <li key={flag} className="flex items-start gap-2 text-sm">
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-amber-500 flex-shrink-0" />
                  {flag}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800 mb-3">Report suspicious listings</h2>
            <p>
              If you spot a suspicious listing, tap the Report icon on the listing page or{' '}
              <Link href="/help/contact" className="text-blue-600 hover:underline">
                open a support ticket
              </Link>{' '}
              using the SCAM category. Our team investigates every report and removes fraudulent listings promptly.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
