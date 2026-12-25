'use client';

import React, { useState } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown, ChevronUp, BookOpen, MessageSquare, Shield, List } from 'lucide-react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';

const faqs = [
  {
    question: 'How do I list a property?',
    answer:
      'Create a free account, then click "Post Property" in the navigation. Fill in the property details, upload photos, and submit for review. Our moderation team will review your listing within 24–48 hours before it goes live.',
  },
  {
    question: 'How does verification work?',
    answer:
      'KejaLens verifies both agents and properties. For agent verification, upload a government-issued ID and proof of agency registration. For property verification, provide title deed or ownership documents. Verified badges appear on approved listings and profiles.',
  },
  {
    question: 'How do I report a scam listing?',
    answer:
      'On any listing page, click the "Report" flag icon and select "Scam". Alternatively, open a support ticket under the SCAM category below and include the listing URL. SCAM and SAFETY reports are automatically escalated as urgent.',
  },
  {
    question: 'What payment methods are accepted?',
    answer:
      'Subscriptions are paid via M-Pesa (Lipa Na M-Pesa), Visa, or Mastercard. Payments go through our secure payment processor. Property transactions between buyers and sellers are handled independently and KejaLens does not process those payments.',
  },
  {
    question: 'How long does moderation take?',
    answer:
      'Standard listings are reviewed within 24–48 hours on business days. If your listing is flagged for additional checks (e.g., pricing anomalies or missing documents), review can take up to 5 business days. You will receive an email at each stage.',
  },
  {
    question: 'How do I cancel my subscription?',
    answer:
      'Go to Account → Subscription and click "Cancel Subscription". Your plan stays active until the end of the current billing period, after which it reverts to the free tier. No refunds are issued for unused days per our Subscription and Refund Policy.',
  },
];

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-gray-50 transition-colors"
        aria-expanded={open}
      >
        <span className="font-medium text-gray-900">{question}</span>
        {open ? (
          <ChevronUp className="w-5 h-5 text-gray-500 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-500 flex-shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-5 pb-4 pt-1 bg-white text-gray-600 text-sm leading-relaxed border-t border-gray-100">
          {answer}
        </div>
      )}
    </div>
  );
}

const guides = [
  {
    icon: List,
    title: 'Listing Guide',
    description: 'Everything you need to create an effective, accurate listing.',
    href: '/help/listing-guide',
  },
  {
    icon: Shield,
    title: 'Verification Guide',
    description: 'How to get your account and properties verified.',
    href: '/help/verification-guide',
  },
  {
    icon: BookOpen,
    title: 'Safety Tips',
    description: 'Protect yourself from scams and fraudulent listings.',
    href: '/help/safety-tips',
  },
];

export default function HelpCentrePage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-gray-900 mb-3">Help Centre</h1>
          <p className="text-gray-500 text-lg">
            Find answers to common questions or get in touch with our support team.
          </p>
        </div>

        {/* FAQ Section */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold text-gray-800 mb-5">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <FaqItem key={faq.question} question={faq.question} answer={faq.answer} />
            ))}
          </div>
        </section>

        {/* Knowledge Base */}
        <section className="mb-12">
          <h2 className="text-xl font-semibold text-gray-800 mb-5">Knowledge Base</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {guides.map((guide) => {
              const Icon = guide.icon;
              return (
                <Link
                  key={guide.href}
                  href={guide.href}
                  className="flex flex-col gap-3 p-5 bg-white border border-gray-200 rounded-lg hover:border-blue-400 hover:shadow-sm transition-all group"
                >
                  <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                    <Icon className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900 group-hover:text-blue-700 transition-colors">
                      {guide.title}
                    </div>
                    <div className="text-sm text-gray-500 mt-0.5">{guide.description}</div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Contact Support */}
        <section className="bg-blue-600 rounded-xl p-8 text-center text-white">
          <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-90" />
          <h2 className="text-xl font-semibold mb-2">Still need help?</h2>
          <p className="text-blue-100 mb-5 text-sm">
            Our support team typically responds within 4 business hours.
          </p>
          <Link
            href="/help/contact"
            className="inline-block bg-white text-blue-700 font-semibold px-6 py-2.5 rounded-lg hover:bg-blue-50 transition-colors"
          >
            Open a Support Ticket
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
