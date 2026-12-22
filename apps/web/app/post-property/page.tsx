'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Home, Key, Trees, Building, Hotel, Layers } from 'lucide-react';
import { KENYA_COUNTIES, getSubAreas } from '../../lib/counties';

type Category = 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

const categories: { value: Category; label: string; icon: React.ElementType }[] = [
  { value: 'RENTAL',      label: 'For Rent',    icon: Home },
  { value: 'SALE',        label: 'For Sale',    icon: Key },
  { value: 'LAND',        label: 'Land',        icon: Trees },
  { value: 'COMMERCIAL',  label: 'Commercial',  icon: Building },
  { value: 'SHORT_STAY',  label: 'Short Stay',  icon: Hotel },
  { value: 'DEVELOPMENT', label: 'Development', icon: Layers },
];

export default function PostPropertyPage() {
  const [category, setCategory] = useState<Category>('RENTAL');
  const [selectedCounty, setSelectedCounty] = useState('');
  const subAreas = getSubAreas(selectedCounty);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface py-16 px-4">
        <div className="mx-auto max-w-2xl">
          {/* Back link */}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline mb-6"
          >
            ← Back to Site
          </Link>

          <div className="bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-8">
            {/* Header */}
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
                Reach thousands of verified buyers and renters across Kenya. Listing is fast, easy and free to get started.
              </p>
            </div>

            {/* Category picker */}
            <div>
              <p className="text-sm font-medium text-ink mb-3">What are you listing?</p>
              <div className="grid grid-cols-3 gap-2">
                {categories.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    className={[
                      'flex flex-col items-center gap-2 rounded-xl border p-4 text-sm font-medium transition-colors',
                      category === value
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-surface text-ink-secondary hover:border-primary/40 hover:text-ink',
                    ].join(' ')}
                  >
                    <Icon size={22} />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Form */}
            <form className="flex flex-col gap-5">
              <Input
                id="prop-title"
                label="Property Title"
                placeholder="e.g. 3-Bedroom Apartment in Westlands"
                required
              />

              {/* County + Area dropdowns */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="prop-county" className="text-sm font-medium text-ink">
                    County <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="prop-county"
                    name="county"
                    required
                    value={selectedCounty}
                    onChange={(e) => setSelectedCounty(e.target.value)}
                    className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="">Select county</option>
                    {KENYA_COUNTIES.map(({ county }) => (
                      <option key={county} value={county}>{county}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="prop-locality" className="text-sm font-medium text-ink">
                    Area / Sub-location <span className="text-red-500">*</span>
                  </label>
                  {subAreas.length > 0 ? (
                    <select
                      id="prop-locality"
                      name="locality"
                      required
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <option value="">Select area</option>
                      {subAreas.map((area) => (
                        <option key={area} value={area}>{area}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      id="prop-locality"
                      name="locality"
                      type="text"
                      required
                      placeholder={selectedCounty ? 'Enter specific area' : 'Select county first'}
                      disabled={!selectedCounty}
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
                    />
                  )}
                </div>
              </div>

              <Input
                id="prop-price"
                label={category === 'RENTAL' || category === 'SHORT_STAY' ? 'Monthly Rent (KES)' : 'Asking Price (KES)'}
                type="number"
                placeholder="e.g. 85000"
                required
              />
              {(category === 'RENTAL' || category === 'SALE' || category === 'DEVELOPMENT' || category === 'SHORT_STAY') && (
                <div className="grid grid-cols-2 gap-4">
                  <Input id="prop-beds" label="Bedrooms" type="number" placeholder="e.g. 3" />
                  <Input id="prop-baths" label="Bathrooms" type="number" placeholder="e.g. 2" />
                </div>
              )}
              <div className="flex flex-col gap-1">
                <label htmlFor="prop-description" className="text-sm font-medium text-ink">
                  Description
                </label>
                <textarea
                  id="prop-description"
                  rows={4}
                  placeholder="Describe the property — features, neighbourhood, nearby amenities..."
                  className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                />
              </div>
              <Input
                id="prop-contact"
                label="Your Phone / WhatsApp"
                type="tel"
                placeholder="+254 700 000 000"
                required
              />

              <div className="pt-2 flex flex-col gap-3">
                <Button variant="primary" size="md" type="submit">
                  Submit Listing
                </Button>
                <p className="text-center text-xs text-ink-secondary">
                  By submitting you agree to our{' '}
                  <a href="/about" className="text-primary hover:underline">terms and conditions</a>.
                  Listings are reviewed before going live.
                </p>
              </div>
            </form>

            <div className="border-t border-surface pt-6 text-center">
              <p className="text-sm text-ink-secondary">
                Already have an account?{' '}
                <a href="/login" className="text-primary font-medium hover:underline">Log in</a>
                {' '}to manage your listings.
              </p>
              <div className="mt-3">
                <ButtonLink href="/register" variant="secondary" size="sm">
                  Create a Free Account
                </ButtonLink>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
