'use client';
import React, { useState } from 'react';
import type { Metadata } from 'next';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

type Category =
  | 'RENTAL'
  | 'SALE'
  | 'LAND'
  | 'COMMERCIAL'
  | 'SHORT_STAY'
  | 'DEVELOPMENT';

const categoryOptions: { value: Category; label: string; note: string }[] = [
  { value: 'RENTAL',      label: 'Rental',       note: 'Bedsitters, rooms, apartments, houses — monthly rent' },
  { value: 'SALE',        label: 'For Sale',      note: 'Bungalows, villas, maisonettes, apartments for outright sale' },
  { value: 'LAND',        label: 'Land',          note: 'Residential, agricultural or commercial plots' },
  { value: 'COMMERCIAL',  label: 'Commercial',    note: 'Offices, retail, warehouses and industrial' },
  { value: 'SHORT_STAY',  label: 'BnB / Short Stay', note: 'Furnished units, nightly or weekly rates' },
  { value: 'DEVELOPMENT', label: 'Development',   note: 'Off-plan or new completed developments' },
];

const kenyanCounties = [
  'Nairobi','Mombasa','Kisumu','Nakuru','Eldoret','Thika','Nyeri','Kiambu',
  'Machakos','Kajiado','Meru','Kisii','Kakamega','Uasin Gishu','Trans Nzoia',
  'Nandi','Kericho','Bomet','Murang\'a','Kirinyaga','Embu','Tharaka-Nithi',
  'Laikipia','Nyandarua','Isiolo','Marsabit','Mandera','Wajir','Garissa',
  'Tana River','Lamu','Kwale','Kilifi','Taita-Taveta','Makueni','Kitui',
  'Siaya','Homa Bay','Migori','Nyamira','Vihiga','Bungoma','Busia',
  'West Pokot','Turkana','Samburu','Baringo','Elgeyo-Marakwet','Narok','Kajiado',
];

export default function PostPropertyPage() {
  const [category, setCategory] = useState<Category>('RENTAL');

  const isLand = category === 'LAND';
  const isSale = category === 'SALE' || category === 'DEVELOPMENT';
  const isShortStay = category === 'SHORT_STAY';
  const needsBedrooms = !isLand && category !== 'COMMERCIAL';

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-surface py-12 px-4">
        <div className="mx-auto max-w-2xl bg-white rounded-2xl shadow-sm border border-surface p-8 flex flex-col gap-8">
          <div>
            <h1 className="font-serif text-3xl text-ink">Post a Property</h1>
            <p className="text-sm text-ink-secondary mt-1">
              Fill in the details below. Your listing will be reviewed before going live.
            </p>
          </div>

          <form className="flex flex-col gap-6">
            {/* Category */}
            <div>
              <p className="text-sm font-semibold text-ink mb-3">Property Type</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {categoryOptions.map(({ value, label, note }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCategory(value)}
                    className={[
                      'flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-colors',
                      category === value
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-surface hover:border-primary/40',
                    ].join(' ')}
                  >
                    <span className="text-sm font-semibold text-ink">{label}</span>
                    <span className="text-xs text-ink-secondary leading-snug">{note}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Basic info */}
            <div className="flex flex-col gap-4">
              <Input
                id="title"
                label="Listing Title"
                placeholder={
                  isLand
                    ? 'e.g. 2-Acre Plot, Ruiru, Kiambu'
                    : isSale
                    ? 'e.g. 4-Bedroom Bungalow, Karen, Nairobi'
                    : 'e.g. 3-Bedroom Apartment, Westlands'
                }
                required
              />
              <div className="flex flex-col gap-1">
                <label htmlFor="description" className="text-sm font-medium text-ink">
                  Description <span className="text-error ml-0.5">*</span>
                </label>
                <textarea
                  id="description"
                  rows={4}
                  placeholder="Describe the property — location details, notable features, nearby amenities…"
                  className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                  required
                />
              </div>
            </div>

            {/* Location */}
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label htmlFor="county" className="text-sm font-medium text-ink">
                  County <span className="text-error ml-0.5">*</span>
                </label>
                <select
                  id="county"
                  required
                  className="w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                >
                  <option value="">Select county…</option>
                  {kenyanCounties.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <Input
                id="locality"
                label="Locality / Area"
                placeholder="e.g. Westlands, Karen, Nyali"
                required
              />
              <Input
                id="address"
                label="Street / Estate Address (optional)"
                placeholder="e.g. off Langata Road, Silanga Estate"
              />
            </div>

            {/* Pricing */}
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  id="price"
                  label={
                    isLand || isSale
                      ? 'Asking Price (KES)'
                      : isShortStay
                      ? 'Price per Night (KES)'
                      : 'Monthly Rent (KES)'
                  }
                  type="number"
                  placeholder="0"
                  required
                />
                {isShortStay && (
                  <Input
                    id="price-weekly"
                    label="Weekly Rate (KES, optional)"
                    type="number"
                    placeholder="0"
                  />
                )}
              </div>
            </div>

            {/* Bedrooms / Bathrooms */}
            {needsBedrooms && (
              <div className="grid grid-cols-2 gap-4">
                <Input
                  id="bedrooms"
                  label="Bedrooms"
                  type="number"
                  placeholder="e.g. 3"
                  required
                />
                <Input
                  id="bathrooms"
                  label="Bathrooms"
                  type="number"
                  placeholder="e.g. 2"
                />
              </div>
            )}

            {/* Land size */}
            {isLand && (
              <div className="grid grid-cols-2 gap-4">
                <Input
                  id="land-size"
                  label="Size"
                  type="number"
                  placeholder="e.g. 5"
                  required
                />
                <div className="flex flex-col gap-1">
                  <label htmlFor="land-unit" className="text-sm font-medium text-ink">Unit</label>
                  <select
                    id="land-unit"
                    className="w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                    <option value="sqm">Square Metres</option>
                  </select>
                </div>
              </div>
            )}

            {/* Contact */}
            <div className="flex flex-col gap-4">
              <Input
                id="contact-name"
                label="Your Name / Business Name"
                placeholder="Jane Mwangi"
                required
              />
              <Input
                id="contact-phone"
                label="Phone / WhatsApp"
                type="tel"
                placeholder="+254 700 000 000"
                required
              />
              <Input
                id="contact-email"
                label="Email (optional)"
                type="email"
                placeholder="you@example.com"
              />
            </div>

            <Button variant="primary" size="md" type="submit">
              Submit for Review
            </Button>
            <p className="text-xs text-muted text-center">
              Your listing will be reviewed within 24 hours. By submitting you agree to our{' '}
              <a href="/terms" className="text-primary hover:underline">Terms</a>.
            </p>
          </form>
        </div>
      </main>
      <Footer />
    </>
  );
}
