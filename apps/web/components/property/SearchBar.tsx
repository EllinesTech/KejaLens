'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Home,
  Key,
  Building2,
  Briefcase,
  Calendar,
  ChevronDown,
  Search,
  MapPin,
  X,
} from 'lucide-react';
import { COUNTY_NAMES, getSubAreas } from '../../lib/counties';
import { PROPERTY_TYPE_OPTIONS } from '../../lib/propertyTypes';

type CategoryKey = 'RENTAL' | 'SALE' | 'SHORT_STAY' | 'COMMERCIAL';
type TabIcon = typeof Home;

const categoryTabs: { key: CategoryKey; label: string; icon: TabIcon }[] = [
  { key: 'RENTAL', label: 'Rent', icon: Key },
  { key: 'SALE', label: 'Buy', icon: Home },
  { key: 'SHORT_STAY', label: 'Short Stay', icon: Calendar },
  { key: 'COMMERCIAL', label: 'Commercial', icon: Briefcase },
];

interface LocationSuggestion {
  display: string;
  county: string;
  subArea?: string;
}

interface LocationEntry extends LocationSuggestion {}

function buildLocationEntries(): LocationEntry[] {
  const entries: LocationEntry[] = [];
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

const MAX_SUGGESTIONS = 8;

export interface SearchBarProps {
  /** If provided, the initial category tab is pre-selected. */
  defaultCategory?: CategoryKey;
  /** If provided, the location input is pre-filled. */
  defaultCounty?: string;
}

export function SearchBar({ defaultCategory, defaultCounty }: SearchBarProps = {}) {
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState<CategoryKey | ''>(defaultCategory ?? '');
  const [locationInput, setLocationInput] = useState(defaultCounty ?? '');
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(
    defaultCounty ? { display: defaultCounty, county: defaultCounty } : null,
  );
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [propertyType, setPropertyType] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [bedrooms, setBedrooms] = useState('');

  const locationEntries = useMemo(buildLocationEntries, []);

  const suggestions = useMemo(() => {
    const query = locationInput.trim().toLowerCase();
    if (!query) return [];
    return locationEntries
      .filter((entry) => entry.display.toLowerCase().includes(query))
      .map((entry, index) => ({
        entry,
        index,
        rank: entry.display.toLowerCase().startsWith(query) ? 0 : 1,
      }))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map(({ entry }) => entry)
      .slice(0, MAX_SUGGESTIONS);
  }, [locationInput, locationEntries]);

  // Property type options change per category
  const categoryKey = activeCategory === '' ? '' : activeCategory;
  const typeOptions = PROPERTY_TYPE_OPTIONS[categoryKey] ?? PROPERTY_TYPE_OPTIONS[''];

  function handleTabClick(key: CategoryKey) {
    setActiveCategory(key);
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
      params.set('q', locationInput.trim());
    }
    if (propertyType) params.set('type', propertyType);
    if (minPrice.trim()) params.set('minPrice', minPrice.trim());
    if (maxPrice.trim()) params.set('maxPrice', maxPrice.trim());
    if (bedrooms) params.set('bedrooms', bedrooms);
    const qs = params.toString();
    router.push('/search' + (qs ? '?' + qs : ''));
  }

  const bedroomOptions = ['', '1', '2', '3', '4', '5'];

  return (
    <form
      onSubmit={handleSearch}
      aria-label="Property search"
      className="w-full bg-white rounded-2xl shadow-lg border border-surface p-4 flex flex-col gap-4"
    >
      {/* Transaction tabs */}
      <div
        className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
        role="tablist"
        aria-label="Transaction type"
      >
        {categoryTabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeCategory === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleTabClick(key)}
              className={[
                'shrink-0 inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-full border text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-ink border-surface hover:border-primary hover:text-primary',
              ].join(' ')}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Location */}
      <div className="relative flex flex-col gap-1">
        <label
          htmlFor="searchbar-location"
          className="text-[10px] font-semibold uppercase tracking-widest text-muted"
        >
          Location
        </label>
        <div className="flex items-center gap-2 rounded-xl border border-surface px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
          <MapPin size={16} className="text-primary shrink-0" aria-hidden="true" />
          <input
            id="searchbar-location"
            type="text"
            value={locationInput}
            onChange={(e) => handleLocationChange(e.target.value)}
            onFocus={() => setSuggestionsOpen(true)}
            onBlur={() => setTimeout(() => setSuggestionsOpen(false), 150)}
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
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        {suggestionsOpen && suggestions.length > 0 && (
          <ul className="absolute left-0 right-0 top-full z-50 mt-1 max-h-56 overflow-y-auto bg-white rounded-xl border border-surface shadow-xl">
            {suggestions.map((suggestion) => (
              <li key={suggestion.display}>
                <button
                  type="button"
                  onMouseDown={() => handleSuggestionClick(suggestion)}
                  className="w-full text-left px-4 py-2.5 text-sm text-ink hover:bg-surface"
                >
                  {suggestion.display}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Property type + Bedrooms row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Property type */}
        <div className="flex-1 flex flex-col gap-1">
          <label
            htmlFor="searchbar-property-type"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Property type
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-surface px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
            <ChevronDown size={15} className="text-primary shrink-0" aria-hidden="true" />
            <select
              id="searchbar-property-type"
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

        {/* Bedrooms */}
        <div className="flex-1 flex flex-col gap-1">
          <label
            htmlFor="searchbar-bedrooms"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Bedrooms
          </label>
          <div className="flex items-center gap-2 rounded-xl border border-surface px-3 py-2.5 focus-within:ring-2 focus-within:ring-primary">
            <ChevronDown size={15} className="text-primary shrink-0" aria-hidden="true" />
            <select
              id="searchbar-bedrooms"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              aria-label="Bedrooms"
              className="bg-transparent text-sm text-ink focus:outline-none w-full appearance-none cursor-pointer"
            >
              <option value="">Any</option>
              {bedroomOptions.filter(Boolean).map((opt) => (
                <option key={opt} value={opt}>
                  {opt === '5' ? '5+' : opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Price range */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 flex flex-col gap-1">
          <label
            htmlFor="searchbar-min-price"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Min price (KES)
          </label>
          <input
            id="searchbar-min-price"
            type="number"
            min={0}
            inputMode="numeric"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            aria-label="Min price (KES)"
            placeholder="Min"
            className="w-full rounded-xl border border-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div className="flex-1 flex flex-col gap-1">
          <label
            htmlFor="searchbar-max-price"
            className="text-[10px] font-semibold uppercase tracking-widest text-muted"
          >
            Max price (KES)
          </label>
          <input
            id="searchbar-max-price"
            type="number"
            min={0}
            inputMode="numeric"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            aria-label="Max price (KES)"
            placeholder="Max"
            className="w-full rounded-xl border border-surface px-3 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {/* Submit */}
      <button
        type="submit"
        aria-label="Search properties"
        className="w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-sm font-bold tracking-wide uppercase px-6 py-3.5 rounded-xl transition-colors"
      >
        <Search size={16} aria-hidden="true" />
        <span>Search Properties</span>
      </button>
    </form>
  );
}
