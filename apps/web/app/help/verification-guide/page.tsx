import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Verification Guide | KejaLens Help Centre',
  description: 'How to verify your account and properties on KejaLens.',
};

export default function VerificationGuidePage() {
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

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Verification Guide</h1>

        <div className="prose prose-gray max-w-none space-y-6 text-gray-700">
          <section>
            <h2 className="text-lg font-semibold text-gray-800">Why verification matters</h2>
            <p>
              Verified accounts display a blue shield badge, signal trustworthiness to prospective buyers and renters, and unlock higher listing quotas. Verification is free and usually takes 2–3 business days.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">Individual agent verification</h2>
            <p>
              Navigate to Account → Verification and upload a clear scan or photo of a valid government-issued ID (national ID, passport, or driving licence). Make sure all four corners of the document are visible and the text is legible.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">Agency verification</h2>
            <p>
              In addition to the individual ID, upload your agency registration certificate from the Estate Agents Registration Board of Kenya (EARB). Both documents must be current and unexpired.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">Property title verification</h2>
            <p>
              To add a verified property badge to a listing, upload the title deed, lease agreement, or allotment letter corresponding to the property. We cross-reference county land records where possible.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">What happens next</h2>
            <p>
              Our team reviews your submission and emails you with approval, rejection, or a request for clarification. Approved verifications are valid for 24 months, after which re-verification is required.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
