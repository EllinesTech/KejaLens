import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Cookie Policy | KejaLens',
  description: 'How KejaLens uses cookies to keep the marketplace working smoothly.',
};

export default function CookiesPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <h1 className="font-serif text-4xl text-ink mb-3">Cookie Policy</h1>
          <p className="text-ink-secondary text-base mb-8">
            KejaLens uses a small set of cookies so the site remembers your session and search
            preferences.
          </p>
          <div className="flex flex-col gap-6 text-base text-ink-secondary leading-relaxed">
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Essential cookies</h2>
              <p>
                Required for signing in, saving searches and keeping your session secure. These
                cannot be disabled.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Analytics cookies</h2>
              <p>
                Help us understand which listings and counties users care about so we can improve
                search results.
              </p>
            </section>
            <section>
              <h2 className="font-serif text-2xl text-ink mb-2">Managing cookies</h2>
              <p>
                You can clear or block cookies in your browser settings at any time; parts of the
                site that rely on them may then stop working.
              </p>
            </section>
          </div>
          <div className="mt-10">
            <ButtonLink href="/privacy" variant="secondary" size="md">
              Read Our Privacy Policy
            </ButtonLink>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
