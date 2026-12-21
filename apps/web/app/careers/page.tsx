import React from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { ButtonLink } from '../../components/ui/Button';

export const metadata: Metadata = {
  title: 'Careers | KejaLens',
  description: 'Join the team building Kenya\u2019s clearest property marketplace.',
};

export default function CareersPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background py-16">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-serif text-4xl text-ink mb-3">Careers at KejaLens</h1>
          <p className="text-ink-secondary text-base max-w-xl mx-auto mb-8">
            We are a small, fast-moving team building property search that Kenyans can trust.
            We hire across engineering, product, listings operations and customer success.
          </p>
          <div className="bg-white rounded-2xl shadow-sm border border-surface p-8 text-left">
            <h2 className="font-serif text-2xl text-ink mb-2">Open roles</h2>
            <p className="text-sm text-ink-secondary mb-6">
              There are no open roles listed right now — send us your profile and we will keep it
              on file for the next opening.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/contact" variant="primary" size="md">
                Contact the Team
              </ButtonLink>
              <ButtonLink href="/about" variant="secondary" size="md">
                About KejaLens
              </ButtonLink>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
