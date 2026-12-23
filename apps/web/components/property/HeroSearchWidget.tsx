'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Home,
  Key,
  Building2,
  Trees,
  Briefcase,
  Calendar,
  Layers,
  MapPin,
  ChevronDown,
  Search,
  X,
  Navigation,
} from 'lucide-react';
import { COUNTY_NAMES, getSubAreas } from '../../lib/counties';
import { PROPERTY_TYPE_OPTIONS } from '../../lib/propertyTypes';
import { nearestCounty } from '../../lib/geo';

type CategoryKey = '' | 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

type TabIcon = typeof Home;

const categoryTabs: { key: CategoryKey; label: string; icon: TabIcon }[] = [
  { key: '', label: 'All Properties', icon: Layers },
  { key: 'RENTAL', label: 'For Rent', icon: Key },
  { key: 'SALE', label: 'For Sale', icon: Home },
  { key: 'LAND', label: 'Land', icon: Trees },
  { key: 'COMMERCIAL', label: 'Commercial', icon: Briefcase },
  { key: 'SHORT_STAY', label: 'Short Stay', icon: Calendar },
  { key: 'DEVELOPMENT', label: 'Developments', icon: Building2 },
];

interface LocationSuggestion {
  display: string;
  county: string;
  subArea?: string;
}

/** Every county plus every known sub-area, shown as "{area}, {county}". */
interface LocationEntry extends LocationSuggestion {}

function buildLocationEntries(): LocationEntry[] {
  const entries: LocationEntry[] = [];
  // Some county lists repeat an area name; de-duplicate so each suggestion
  // renders once and keeps a unique React key.
  const seen = new Set<string>();
  for (const county of COUNTY_NAMES) {
    for (const area of [county, ...getSubAreas(county)]) {
      const display = area === county ? county : `${area}, ${county}`;
      if (seen.has(display)) continue;
      seen.add(display);
      entries.push(area === county ? { display, county } : { display, county, subArea: area });
    }
  }
  return entries;
}

const GEO_UNAVAILABLE_MESSAGE = 'Location access is not available — please type your area.';
const MAX_SUGGESTIONS = 8;

export function HeroSearchWidget() {
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState<CategoryKey>('');
  const [locationInput, setLocationInput] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [propertyType, setPropertyType] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [geoMessage, setGeoMessage] = useState('');

  const locationEntries = useMemo(buildLocationEntries, []);

  const suggestions = useMemo(() => {
    const query = locationInput.trim().toLowerCase();
    if (!query) return [];
    return (
      locationEntries
        .filter((entry) => entry.display.toLowerCase().includes(query))
        // Prefix matches (typed start of an area) surface before looser substring
        // hits so the 8-item cap keeps the most likely suggestions on screen.
        .map((entry, index) => ({
          entry,
          index,
          rank: entry.display.toLowerCase().startsWith(query) ? 0 : 1,
        }))
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .map(({ entry }) => entry)
        .slice(0, MAX_SUGGESTIONS)
    );
  }, [locationInput, locationEntries]);

  const typeOptions = PROPERTY_TYPE_OPTIONS[activeCategory];
  const rentAware = activeCategory === 'RENTAL' || activeCategory === 'SHORT_STAY';
  const minPriceLabel = rentAware ? 'Min rent (KES/month)' : 'Min price (KES)';
  const maxPriceLabel = rentAware ? 'Max rent' : 'Max price';

  function handleTabClick(key: CategoryKey) {
    setActiveCategory(key);
    // Option lists differ per tab, so any prior selection is no longer valid.
    setPropertyType('');
  }

  function handleLocationChange(value: string) {
    setLocationInput(value);
    setSelectedLocation(null);
    setSuggestionsOpen(true);
  }

  function handleSuggestionClick(suggestion: LocationSuggestion) {
    setLocationInput(suggestion.display);
    setSelectedLocation(suggestion);
    setSuggestionsOpen(false);
  }

  function clearLocation() {
    setLocationInput('');
    setSelectedLocation(null);
    setSuggestionsOpen(false);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (activeCategory) params.set('category', activeCategory);
    if (selectedLocation && selectedLocation.display === locationInput) {
      params.set('county', selectedLocation.county);
      if (selectedLocation.subArea) params.set('subArea', selectedLocation.subArea);
    } else if (locationInput.trim()) {
      // Free-typed unmatched location: carried as q only, which filters nothing.
      params.set('q', locationInput.trim());
    }
    if (propertyType) params.set('type', propertyType);
    if (minPrice.trim()) params.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
    const qs = params.toString();
    router.push('/explore' + (qs ? '?' + qs : ''));
  }

  function handleReset() {
    setActiveCategory('');
    clearLocation();
    setPropertyType('');
    setMinPrice('');
    setMaxPrice('');
    setGeoMessage('');
  }

  function handleUseLocation() {
    setGeoMessage('');
    const geo = typeof navigator !== 'undefined' ? navigator.geolocation : undefined;
    if (!geo?.getCurrentPosition) {
      setGeoMessage(GEO_UNAVAILABLE_MESSAGE);
      return;
    }
    try {
      geo.getCurrentPosition(
        (position) => {
          const county = nearestCounty(position.coords.latitude, position.coords.longitude);
          setLocationInput(county);
          setSelectedLocation({ display: county, county });
          setSuggestionsOpen(false);
        },
        () => setGeoMessage(GEO_UNAVAILABLE_MESSAGE),
      );
    } catch {
      setGeoMessage(GEO_UNAVAILABLE_MESSAGE);
    }
  }

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* ── Category tabs ──────────────────────────────────────────────────── */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        role="tablist"
        aria-label="Search by category"
      >
        {categoryTabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeCategory === key;
          return (
            <button
              key={label}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabClick(key)}
              className={[
                'shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white/85 text-ink border-white/50 hover:border-primary',
              ].join(' ')}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Search card ─────────────────────────────────────────────────────── */}
      <form
        onSubmit={handleSearch}
        aria-label="Property search"
        className="w-full bg-white rounded-2xl shadow-2xl border border-white/60 p-4 flex flex-col gap-4"
      >
        {/* Location autocomplete */}
        <div className="relative flex flex-col gap-1">
          <label
            htmlFor="hero-location"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Location
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-surface px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
            <MapPin size={18} className="text-primary shrink-0" aria-hidden="true" />
            <input
              id="hero-location"
              type="text"
              value={locationInput}
              onChange={(e) => handleLocationChange(e.target.value)}
              onFocus={() => setSuggestionsOpen(true)}
              placeholder="County, town or area…"
              autoComplete="off"
              aria-label="Location"
              className="bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none w-full min-w-0"
            />
            {locationInput && (
              <button
                type="button"
                onClick={clearLocation}
                aria-label="Clear location"
                className="shrink-0 text-muted hover:text-ink"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {suggestionsOpen && suggestions.length > 0 && (
            <ul className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto bg-white rounded-xl border border-surface shadow-xl">
              {suggestions.map((suggestion) => (
                <li key={suggestion.display}>
                  <button
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-4 py-2.5 text-sm text-ink hover:bg-surface"
                  >
                    {suggestion.display}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Property type */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor="hero-property-type"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Property type
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-surface px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
            <ChevronDown size={18} className="text-primary shrink-0" aria-hidden="true" />
            <select
              id="hero-property-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              aria-label="Property type"
              className="bg-transparent text-sm text-ink focus:outline-none w-full appearance-none cursor-pointer"
            >
              <option value="">Any type</option>
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Price range */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex flex-col gap-1">
            <label
              htmlFor="hero-min-price"
              className="text-[10px] font-semibold uppercase tracking-widest text-muted"
            >
              {minPriceLabel}
            </label>
            <input
              id="hero-min-price"
              type="number"
              min={0}
              inputMode="numeric"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              aria-label={minPriceLabel}
              placeholder="Min"
              className="w-full rounded-xl border border-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <label
              htmlFor="hero-max-price"
              className="text-[10px] font-semibold uppercase tracking-widest text-muted"
            >
              {maxPriceLabel}
            </label>
            <input
              id="hero-max-price"
              type="number"
              min={0}
              inputMode="numeric"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              aria-label={maxPriceLabel}
              placeholder="Max"
              className="w-full rounded-xl border border-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            type="submit"
            aria-label="Search properties"
            className="flex-1 inline-flex items-center justify-center gap-2 bg-primary hover:bg-[#166534] text-white text-sm font-bold tracking-wide uppercase px-6 py-3.5 rounded-xl transition-colors"
          >
            <Search size={16} aria-hidden="true" />
            <span>Search Properties</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="shrink-0 inline-flex items-center justify-center px-4 py-3 rounded-xl text-sm font-medium text-ink-secondary border border-surface hover:border-primary hover:text-primary transition-colors"
          >
            Reset
          </button>
        </div>

        {/* Optional current location — click-only, never prompts on load */}
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={handleUseLocation}
            className="self-start inline-flex items-center gap-2 text-xs font-medium text-primary hover:text-[#166534]"
          >
            <Navigation size={14} aria-hidden="true" />
            Use my current location
          </button>
          {geoMessage && <p className="text-xs text-accent">{geoMessage}</p>}
        </div>
      </form>
    </div>
  );
}
