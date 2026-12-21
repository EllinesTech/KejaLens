import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

export const metadata: Metadata = {
  title: 'Privacy Policy | KejaLens',
  description: 'How KejaLens collects, uses and protects your personal data.',
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main>
        <section className="bg-surface py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <h1 className="font-serif text-4xl text-ink mb-4">Privacy Policy</h1>
            <p className="text-ink-secondary text-sm mb-8">Last updated: 2025</p>
            <div className="prose prose-sm max-w-none text-ink-secondary">
              <p>
                KejaLens, operated by Ellines Tech, is committed to protecting your personal data
                in accordance with the Kenya Data Protection Act, 2019.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">1. Data We Collect</h2>
              <p>
                We collect the information you provide when creating an account or posting a listing
                (name, email, phone number), and usage data such as searches and listing views.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">2. How We Use Your Data</h2>
              <p>
                We use your data to operate the platform, send listing alerts, process payments and
                improve our service. We do not sell your data to third parties.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">3. Data Sharing</h2>
              <p>
                Your contact details are shared with other users only when you choose to make an
                enquiry or list a property. We use Cloudflare for infrastructure and may share
                analytics data in aggregate form.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">4. Your Rights</h2>
              <p>
                You have the right to access, correct or delete your personal data. Contact us at{' '}
                <a href="mailto:kejalens@ellines.co.ke" className="text-primary hover:underline">
                  kejalens@ellines.co.ke
                </a>{' '}
                to exercise these rights.
              </p>
              <h2 className="font-serif text-xl text-ink mt-8 mb-3">5. Cookies</h2>
              <p>
                We use essential cookies for authentication and analytics cookies to understand how
                the platform is used. You can disable non-essential cookies in your browser
                settings.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
