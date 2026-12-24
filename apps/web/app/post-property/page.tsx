'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Home, Key, Trees, Building, Hotel, Layers } from 'lucide-react';
import { COUNTY_NAMES, getSubAreas } from '../../lib/counties';
import { getCustomAreas, addCustomArea, toTitleCase } from '../../lib/customAreas';
import LocationPickerLoader from '../../components/map/LocationPickerLoader';
import { getEnv } from '../../lib/env';
import { useAuth } from '../../lib/auth-context';

type Category = 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

const categories: { value: Category; label: string; icon: React.ElementType }[] = [
  { value: 'RENTAL', label: 'For Rent', icon: Home },
  { value: 'SALE', label: 'For Sale', icon: Key },
  { value: 'LAND', label: 'Land', icon: Trees },
  { value: 'COMMERCIAL', label: 'Commercial', icon: Building },
  { value: 'SHORT_STAY', label: 'Short Stay', icon: Hotel },
  { value: 'DEVELOPMENT', label: 'Development', icon: Layers },
];

export default function PostPropertyPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [category, setCategory] = useState<Category>('RENTAL');
  const [county, setCounty] = useState('');
  const [subArea, setSubArea] = useState('');
  const [customAreaInput, setCustomAreaInput] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('');
  const [bathrooms, setBathrooms] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [communityAreas, setCommunityAreas] = useState<string[]>([]);

  const subAreas = getSubAreas(county);

  useEffect(() => {
    setCommunityAreas(getCustomAreas(county));
  }, [county]);

  const allAreas = [...subAreas, ...communityAreas];
  const trimmedInput = customAreaInput.trim();
  const titledInput = trimmedInput ? toTitleCase(trimmedInput) : '';
  const alreadyInList =
    titledInput.length >= 2 && allAreas.some((a) => a.toLowerCase() === trimmedInput.toLowerCase());

  function handleCountyChange(value: string) {
    setCounty(value);
    setSubArea('');
    setCustomAreaInput('');
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors([]);

    if (!user) {
      router.replace('/login?next=/post-property');
      return;
    }

    let effectiveSubArea = subArea;
    if (trimmedInput.length >= 2 && !alreadyInList) {
      const saved = addCustomArea(county, trimmedInput);
      if (saved) {
        effectiveSubArea = saved;
        setCommunityAreas(getCustomAreas(county));
      }
    } else if (trimmedInput.length >= 2 && alreadyInList) {
      effectiveSubArea = titledInput;
    }

    setSubmitting(true);
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const body: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        category,
        county,
        locality: effectiveSubArea || county,
        priceAmount: parseFloat(price),
        amenities: [],
        mediaRefs: [],
      };
      if (bedrooms) body.bedrooms = parseInt(bedrooms, 10);
      if (bathrooms) body.bathrooms = parseInt(bathrooms, 10);
      if (lat !== null) body.latitude = lat;
      if (lng !== null) body.longitude = lng;

      const res = await fetch(`${apiUrl}/listings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setErrors([typeof data.message === 'string' ? data.message : 'Submission failed. Please try again.']);
        return;
      }

      setSubmitted(true);
    } catch {
      setErrors(['Could not reach KejaLens. Check your connection and try again.']);
    } finally {
      setSubmitting(false);
    }
  }

  if (!isLoading && !user) {
    router.replace('/login?next=/post-property');
    return null;
  }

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

            {errors.length > 0 && (
              <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {errors.map((err, i) => <p key={i}>{err}</p>)}
              </div>
            )}

            {submitted ? (
              <div className="rounded-lg bg-green-50 border border-green-200 px-6 py-8 text-center">
                <h2 className="font-serif text-xl text-green-900 mb-2">Listing submitted!</h2>
                <p className="text-sm text-green-800 mb-4">
                  Your listing has been received and is under review. We&apos;ll notify you once it&apos;s live.
                </p>
                <Link href="/account/listings" className="text-sm font-medium text-primary hover:underline">
                  View my listings →
                </Link>
              </div>
            ) : (
              <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
                <Input
                  id="prop-title"
                  label="Property Title"
                  placeholder="e.g. 3-Bedroom Apartment in Westlands"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />

                {/* County & sub-area */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="prop-county" className="text-sm font-medium text-ink">
                      County <span className="text-red-500">*</span>
                    </label>
                    <select
                      id="prop-county"
                      value={county}
                      onChange={(e) => handleCountyChange(e.target.value)}
                      required
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <option value="">Select county</option>
                      {COUNTY_NAMES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="prop-subarea" className="text-sm font-medium text-ink">
                      Sub-area / Constituency
                    </label>
                    <select
                      id="prop-subarea"
                      value={subArea}
                      onChange={(e) => setSubArea(e.target.value)}
                      disabled={!county}
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <option value="">
                        {county ? 'Select sub-area' : '— select county first —'}
                      </option>
                      {subAreas.length > 0 && (
                        <optgroup label="Official Areas">
                          {subAreas.map((a) => <option key={a} value={a}>{a}</option>)}
                        </optgroup>
                      )}
                      {communityAreas.length > 0 && (
                        <optgroup label="Community Added">
                          {communityAreas.map((a) => <option key={a} value={a}>{a}</option>)}
                        </optgroup>
                      )}
                    </select>
                  </div>
                </div>

                {/* Custom area input */}
                {county && (
                  <div className="flex flex-col gap-1">
                    <label htmlFor="prop-custom-area" className="text-sm font-medium text-ink">
                      Area not listed? Add it here
                    </label>
                    <input
                      id="prop-custom-area"
                      type="text"
                      value={customAreaInput}
                      onChange={(e) => setCustomAreaInput(e.target.value)}
                      placeholder="e.g. Mathare, Ruaka Estate..."
                      className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                    />
                    {alreadyInList && (
                      <p className="text-xs text-amber-600 mt-0.5">
                        Already in list — select it from the dropdown above.
                      </p>
                    )}
                    {!alreadyInList && trimmedInput.length > 0 && trimmedInput.length < 2 && (
                      <p className="text-xs text-red-500 mt-0.5">Please enter at least 2 characters.</p>
                    )}
                    {!alreadyInList && trimmedInput.length >= 2 && (
                      <p className="text-xs text-green-600 mt-0.5">
                        &ldquo;{titledInput}&rdquo; will be added as a new area for {county}.
                      </p>
                    )}
                  </div>
                )}

                {/* Location picker */}
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium text-ink">Pin Location on Map</p>
                  <LocationPickerLoader
                    onLocationChange={(la, ln) => { setLat(la); setLng(ln); }}
                  />
                  {lat != null && lng != null && (
                    <p className="text-xs text-ink-secondary">
                      Pin set: {lat.toFixed(5)}, {lng.toFixed(5)}
                    </p>
                  )}
                </div>

                <Input
                  id="prop-price"
                  label={category === 'RENTAL' || category === 'SHORT_STAY' ? 'Monthly Rent (KES)' : 'Asking Price (KES)'}
                  type="number"
                  placeholder="e.g. 85000"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />

                {(category === 'RENTAL' || category === 'SALE' || category === 'DEVELOPMENT' || category === 'SHORT_STAY') && (
                  <div className="grid grid-cols-2 gap-4">
                    <Input id="prop-beds" label="Bedrooms" type="number" placeholder="e.g. 3"
                      value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} />
                    <Input id="prop-baths" label="Bathrooms" type="number" placeholder="e.g. 2"
                      value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label htmlFor="prop-description" className="text-sm font-medium text-ink">
                    Description <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="prop-description"
                    rows={4}
                    placeholder="Describe the property — features, neighbourhood, nearby amenities..."
                    required
                    minLength={20}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="block w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                  />
                </div>

                <div className="pt-2 flex flex-col gap-3">
                  <Button variant="primary" size="md" type="submit" disabled={submitting}>
                    {submitting ? 'Submitting…' : 'Submit Listing'}
                  </Button>
                  <p className="text-center text-xs text-ink-secondary">
                    By submitting you agree to our{' '}
                    <a href="/property-listing-policy" className="text-primary hover:underline">
                      listing policy
                    </a>
                    . Listings are reviewed before going live.
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
