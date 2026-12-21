import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Privacy Policy | KejaLens',
  description: 'How KejaLens collects, uses and protects your personal information.',
};

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-serif text-4xl text-ink mb-3">Privacy Policy</h1>
          <p className="text-ink-secondary text-base mb-8">
            KejaLens collects only the information needed to run Kenya&apos;s clearest property
            marketplace. This page summarises what we gather and how it is used.
          </p>
          <div className="flex flex-col gap-6 text-base text-ink-secondary leading-relaxed">
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Information we collect</h2>
              <p>
                Account details you provide when registering (name, email, phone), listing details
                you publish, and basic usage data that helps us improve search and recommendations.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">How we use it</h2>
              <p>
                To operate your account, display your listings, connect you with verified buyers and
                tenants, and keep the platform secure. We never sell your personal data.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Your choices</h2>
              <p>
                You can request access to, correction of, or deletion of your data at any time by
                contacting kejalens@ellines.co.ke.
              </p>
            </section>
          </div>
          <div className="mt-10">
            <ButtonLink href="/explore" variant="primary" size="md">
              Start Exploring
            </ButtonLink>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
