import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Terms of Service | KejaLens',
  description: 'Read the KejaLens terms and conditions of use.',
};

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h1 className="font-serif text-4xl text-ink mb-4">Terms of Service</h1>
            <p className="text-ink-secondary text-sm mb-8">Last updated: 2025</p>
            <div className="prose prose-sm max-w-none text-ink-secondary">
              <p>
                By using KejaLens you agree to these terms. Please read them carefully. These terms
                govern your use of the KejaLens platform, operated by Ellines Tech on behalf of
                KejaLens.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">1. Use of the Platform</h2>
              <p>
                KejaLens is a property listing marketplace for the Kenyan market. You may use the
                platform to search for, list and enquire about properties. You must be at least 18
                years old to create an account.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">2. Listings</h2>
              <p>
                Property owners and agents are responsible for the accuracy of their listings.
                KejaLens reserves the right to remove any listing that is fraudulent, misleading or
                in violation of Kenyan law.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">3. Payments</h2>
              <p>
                Subscription and listing fees are paid in advance via M-Pesa or card. Fees are
                non-refundable unless KejaLens removes a listing in error.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">4. Limitation of Liability</h2>
              <p>
                KejaLens acts as a marketplace only. We are not a party to any transaction between
                a property owner and a buyer or renter. Always view a property in person before
                making any payment.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">5. Contact</h2>
              <p>
                For questions about these terms, contact us at{' '}
                <a href="mailto:kejalens@ellines.co.ke" className="text-primary hover:underline">
                  kejalens@ellines.co.ke
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
