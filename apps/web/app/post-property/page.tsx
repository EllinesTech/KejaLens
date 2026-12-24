'use client';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import ListingEditor from '../../components/listings/ListingEditor';

export default function PostPropertyPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface py-16 px-4">
        <div className="mx-auto max-w-2xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mb-6"
          >
            ← Back to Site
          </Link>

          <div className="bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <Image
                src="/brand/logo.png"
                alt="KejaLens™"
                width={2172}
                height={724}
                className="h-12 w-auto object-contain"
              />
              <h1 className="font-serif text-3xl text-ink">Post a Property</h1>
              <p className="text-ink-secondary text-sm max-w-md">
                Reach thousands of verified buyers and renters across Kenya. Listing is fast, easy
                and free to get started.
              </p>
            </div>

            <ListingEditor />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
