import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Listing Guide | KejaLens Help Centre',
  description: 'Step-by-step guide to creating a great property listing on KejaLens.',
};

export default function ListingGuidePage() {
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

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Listing Guide</h1>

        <div className="prose prose-gray max-w-none space-y-6 text-gray-700">
          <section>
            <h2 className="text-lg font-semibold text-gray-800">1. Create your account</h2>
            <p>
              Before posting, register at <Link href="/register" className="text-blue-600 hover:underline">/register</Link> and verify your email address. Listings submitted from unverified accounts are held pending verification.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">2. Choose the right category</h2>
            <p>
              Select from Buy, Rent, Short Stay, Commercial, Developments, or Land. Incorrect categories slow moderation — a property can only appear in one primary category.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">3. Write an accurate description</h2>
            <p>
              Include the number of bedrooms, bathrooms, total area in square metres, available amenities (parking, generator, water storage), and the neighbourhood name. Avoid vague phrases like "prime location" without supporting detail.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">4. Set a realistic price</h2>
            <p>
              Price your listing within 15% of comparable properties in the same area. Prices significantly above or below market averages trigger an automatic flag for manual review and may delay publication.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">5. Upload high-quality photos</h2>
            <p>
              Minimum 4 photos required; at least one must show the exterior, one the main bedroom, and one the kitchen or living area. Photos must be your own or legally licensed — screenshots from other sites are rejected.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-gray-800">6. Submit for review</h2>
            <p>
              After submission your listing enters the moderation queue. You will receive an email once it is approved, rejected, or if additional information is needed. Standard review takes 24–48 hours on business days.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
