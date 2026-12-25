import React from 'react';
import type { Metadata } from 'next';
import { AlertTriangle, Shield, Eye } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { COMPANY_INFO } from '../../lib/company-info';

export const metadata: Metadata = {
  title: 'Stay Safe | KejaLens',
  description: 'Important safety guidance for property hunters and advertisers on KejaLens.',
  openGraph: {
    title: 'Stay Safe | KejaLens',
    description: 'Important safety guidance for property hunters and advertisers on KejaLens.',
  },
};

export default function SafetyPage() {
  return (
    <>
      <Navbar />
      <main className="bg-background min-h-screen">
        {/* Hero warning */}
        <section className="bg-amber-50 border-b border-amber-200 py-10">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-start gap-4">
              <AlertTriangle className="text-amber-600 mt-1 shrink-0" size={28} />
              <div>
                <h1 className="font-serif text-2xl text-ink mb-3">Stay Safe on KejaLens</h1>
                <p className="text-base font-semibold text-amber-900 leading-relaxed">
                  Never pay a deposit or viewing fee to an individual before independently verifying
                  the property, the advertiser&apos;s authority and the transaction arrangements.
                </p>
              </div>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
          {/* Platform disclaimer */}
          <div className="bg-white border border-surface rounded-xl p-6 mb-8">
            <div className="flex items-start gap-3">
              <Eye className="text-primary mt-1 shrink-0" size={20} />
              <p className="text-sm text-ink-secondary">
                KejaLens is a marketplace platform. We do not own the properties listed and cannot
                guarantee every transaction is safe. Use the guidance below to protect yourself.
              </p>
            </div>
          </div>

          {/* Common fraud warnings */}
          <div className="mb-10">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="text-primary" size={20} />
              <h2 className="font-serif text-xl text-ink">Common Property Fraud Warnings</h2>
            </div>
            <ul className="flex flex-col gap-4">
              {[
                {
                  title: 'Fake Landlords',
                  desc: 'Someone poses as the property owner but has no legal title to let or sell. Always verify ownership through the Ministry of Lands or a licensed conveyancer.',
                },
                {
                  title: 'Impersonated Agents',
                  desc: 'Fraudsters claim to represent a reputable agency they have no connection to. Ask for EARB registration and verify directly with the agency.',
                },
                {
                  title: 'Fake Title Deeds',
                  desc: 'Forged or duplicated title deeds are presented to create false legitimacy. Conduct a title search at the relevant lands registry before proceeding.',
                },
                {
                  title: 'Unauthorised Deposit Requests',
                  desc: 'You are asked to pay a "holding deposit" before viewing, before signing any agreement, or via mobile money to a personal number. Legitimate transactions go through formal channels.',
                },
                {
                  title: 'Money-Before-Viewing Demands',
                  desc: 'A viewing fee is demanded before you can see the property. Reputable landlords and agents do not charge to view a property.',
                },
                {
                  title: 'Misleading Photographs',
                  desc: 'Listing photos may be stock images or images of a different property. Request a live video call or visit before committing.',
                },
                {
                  title: 'Fraudulent WhatsApp Accounts',
                  desc: 'Scammers create WhatsApp accounts impersonating KejaLens support or estate agents to solicit payments. KejaLens will never request payment via WhatsApp.',
                },
              ].map(({ title, desc }) => (
                <li key={title} className="bg-white border border-surface rounded-xl p-5">
                  <h3 className="font-semibold text-ink text-sm mb-1">{title}</h3>
                  <p className="text-sm text-ink-secondary">{desc}</p>
                </li>
              ))}
            </ul>
          </div>

          {/* Safe steps */}
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 mb-8">
            <h2 className="font-semibold text-ink mb-3">Before You Pay Anything</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-ink">
              <li>Verify the advertiser&apos;s identity and authority independently.</li>
              <li>Visit and physically inspect the property with a trusted person.</li>
              <li>
                Conduct a title search with the relevant lands registry or a licensed advocate.
              </li>
              <li>Use a licensed advocate for any transaction; never skip the legal stage.</li>
              <li>Keep records of all communications and agreements.</li>
            </ol>
          </div>

          {/* Report fraud */}
          <div className="border border-surface rounded-xl p-6">
            <h2 className="font-semibold text-ink mb-2">Report Suspicious Activity</h2>
            <p className="text-sm text-ink-secondary mb-3">
              If you encounter a suspicious listing or advertiser, use the &ldquo;Report
              Property&rdquo; button on any listing page, or contact us:
            </p>
            <a
              href={`mailto:${COMPANY_INFO.emails.support}`}
              className="text-primary underline text-sm"
            >
              {COMPANY_INFO.emails.support}
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
