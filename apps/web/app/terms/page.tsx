import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Terms of Service | KejaLens',
  description: 'The terms that govern your use of the KejaLens property marketplace.',
};

export default function TermsPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-serif text-4xl text-ink mb-3">Terms of Service</h1>
          <p className="text-ink-secondary text-base mb-8">
            These terms govern your use of KejaLens, including browsing listings, creating an
            account and publishing properties.
          </p>
          <div className="flex flex-col gap-6 text-base text-ink-secondary leading-relaxed">
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Using KejaLens</h2>
              <p>
                You agree to use the platform lawfully and to provide accurate information in your
                listings and account profile.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Listings</h2>
              <p>
                Listing owners are responsible for the accuracy of prices, locations and property
                details. KejaLens may verify or remove listings that breach these terms.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Liability</h2>
              <p>
                KejaLens connects buyers, renters, landlords and agents but is not a party to any
                transaction agreed between them.
              </p>
            </section>
          </div>
          <div className="mt-10">
            <ButtonLink href="/contact" variant="primary" size="md">
              Contact Us
            </ButtonLink>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
