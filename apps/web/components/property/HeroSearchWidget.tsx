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
  Locate,
  ChevronDown,
  Search,
  Tag,
} from 'lucide-react';
import { COUNTY_NAMES, getSubAreas } from '../../lib/counties';
import { PROPERTY_TYPE_OPTIONS } from '../../lib/propertyTypes';
import { nearestCounty } from '../../lib/geo';

type CategoryKey = '' | 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

type TabIcon = typeof Home;

const categoryTabs: { key: CategoryKey; label: string; icon: TabIcon }[] = [
  { key: '', label: 'All Properties', icon: Home },
  { key: 'RENTAL', label: 'For Rent', icon: Key },
  { key: 'SALE', label: 'For Sale', icon: Layers },
  { key: 'LAND', label: 'Land', icon: Trees },
  { key: 'COMMERCIAL', label: 'Commercial', icon: Building2 },
  { key: 'SHORT_STAY', label: 'Short Stay', icon: Calendar },
  { key: 'DEVELOPMENT', label: 'Developments', icon: Briefcase },
];

const PRICE_RANGE_OPTIONS = [
  { value: '', label: 'Any Price' },
  { value: '0-50000', label: 'Under KES 50K' },
  { value: '50000-100000', label: 'KES 50K – 100K' },
  { value: '100000-300000', label: 'KES 100K – 300K' },
  { value: '300000-500000', label: 'KES 300K – 500K' },
  { value: '500000-1000000', label: 'KES 500K – 1M' },
  { value: '1000000-5000000', label: 'KES 1M – 5M' },
  { value: '5000000-', label: 'Above KES 5M' },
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

const GEO_UNAVAILABLE_MESSAGE = 'Location access is not available — please type your area.';
const MAX_SUGGESTIONS = 8;

export function HeroSearchWidget() {
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState<CategoryKey>('');
  const [locationInput, setLocationInput] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<LocationSuggestion | null>(null);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [propertyType, setPropertyType] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [geoMessage, setGeoMessage] = useState('');
  // Mobile-only "Advanced Filters" disclosure for the remaining category tabs.
  const [advancedOpen, setAdvancedOpen] = useState(false);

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

  const typeOptions = PROPERTY_TYPE_OPTIONS[activeCategory];
  const rentAware = activeCategory === 'RENTAL' || activeCategory === 'SHORT_STAY';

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
    if (priceRange) {
      const [min, max] = priceRange.split('-');
      if (min) params.set('minPrice', min);
      if (max) params.set('maxPrice', max);
    }
    const qs = params.toString();
    router.push('/explore' + (qs ? '?' + qs : ''));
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
    <div className="bg-white rounded-3xl border border-white/80 shadow-[0_24px_70px_rgba(4,24,20,0.24)] ring-1 ring-black/5 overflow-visible">
      {/* ── Category tabs row ─────────────────────────────────────────────── */}
      {/* Mobile (≤430px): exactly three tabs (All Properties / For Rent / For Sale)
          in an equal 3-column grid — no horizontal scrolling. The remaining tabs
          move into the "Advanced Filters" row below. */}
      <div
        className="flex items-center gap-1 px-3 pt-3 pb-2 overflow-x-auto scrollbar-hide -mx-3 px-3 snap-x snap-mandatory max-[430px]:grid max-[430px]:grid-cols-3 max-[430px]:gap-1.5 max-[430px]:overflow-visible max-[430px]:snap-none max-[430px]:pb-0"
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
                'shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap min-h-[44px]',
                // Mobile sizing: 40px pills, centred in their grid cell.
                'max-[430px]:min-h-0 max-[430px]:h-10 max-[430px]:px-1 max-[430px]:gap-1 max-[430px]:rounded-lg max-[430px]:text-[11px] max-[430px]:justify-center max-[430px]:whitespace-nowrap',
                // Tabs beyond the first three are hidden on mobile; shown via Advanced Filters.
                key === 'LAND' || key === 'COMMERCIAL' || key === 'SHORT_STAY' || key === 'DEVELOPMENT'
                  ? 'max-[430px]:hidden'
                  : '',
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-ink-secondary hover:text-primary hover:bg-surface',
              ].join(' ')}
            >
              <Icon
                aria-hidden="true"
                className={[
                  // Show icon for first 3 tabs on mobile; hide for desktop size class revert
                  key === 'LAND' || key === 'COMMERCIAL' || key === 'SHORT_STAY' || key === 'DEVELOPMENT'
                    ? 'max-[430px]:hidden'
                    : 'max-[430px]:w-[14px] max-[430px]:h-[14px]',
                  isActive ? 'text-white' : 'text-brand-gold',
                ].join(' ')}
                size={15}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Search fields row ─────────────────────────────────────────────── */}
      <form
        onSubmit={handleSearch}
        aria-label="Property search"
        className="px-3 pb-3 max-[430px]:pt-2 max-[430px]:pb-2"
      >
        {/* On xl screens: single row with 3 fields + button. On smaller: stack fields then button */}
        <div className="flex flex-col xl:flex-row xl:items-stretch gap-2 xl:gap-0 max-[430px]:gap-2">

          {/* Location field */}
          <div className="relative xl:flex-[2] xl:min-w-0">
            <div className="flex flex-col border border-surface xl:border-r-0 xl:rounded-l-xl xl:rounded-r-none rounded-xl px-3.5 py-3 min-h-[48px] focus-within:ring-2 focus-within:ring-primary focus-within:z-10 bg-white h-full max-[430px]:h-[50px] max-[430px]:py-0 max-[430px]:justify-center">
              <span className="text-[11px] font-semibold text-ink-secondary mb-1 max-[430px]:hidden">Where?</span>
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-primary shrink-0" aria-hidden="true" />
                <input
                  type="text"
                  value={locationInput}
                  onChange={(e) => handleLocationChange(e.target.value)}
                  onFocus={() => setSuggestionsOpen(true)}
                  onBlur={() => setTimeout(() => setSuggestionsOpen(false), 150)}
                  placeholder="County, town, estate or area..."
                  autoComplete="off"
                  aria-label="Location"
                  className="bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none w-full min-w-0"
                />
                <button
                  type="button"
                  onClick={handleUseLocation}
                  aria-label="Use my current location"
                  title="Use my current location"
                  className="shrink-0 text-muted hover:text-brand-gold transition-colors"
                >
                  <Locate size={15} aria-hidden="true" />
                </button>
              </div>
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
            {geoMessage && (
              <p className="absolute top-full mt-1 left-0 text-xs text-error bg-white px-2 py-1 rounded shadow z-50">
                {geoMessage}
              </p>
            )}
          </div>

          {/* Property Type + Price Range — side by side (50/50) on mobile via a
              two-column grid wrapper; stacked between 431px and xl; joined into
              the single desktop row at xl with the same flex ratios as before. */}
          <div className="flex flex-col gap-2 max-[430px]:grid max-[430px]:grid-cols-2 max-[430px]:gap-2 xl:flex-row xl:gap-0 xl:flex-[3] xl:min-w-0">
          {/* Property Type field */}
          <div className="xl:flex-[1.5] xl:min-w-0">
            <div className="flex flex-col border border-surface xl:border-r-0 xl:rounded-none rounded-xl px-3.5 py-3 min-h-[48px] focus-within:ring-2 focus-within:ring-primary focus-within:z-10 bg-white h-full max-[430px]:h-[56px] max-[430px]:py-1.5 max-[430px]:px-3 max-[430px]:justify-center">
              <span className="block text-[11px] font-semibold text-ink-secondary mb-1 max-[430px]:text-[10px] max-[430px]:text-gray-500 max-[430px]:mb-0.5">Property Type</span>
              <div className="flex items-center gap-1.5 max-[430px]:gap-1">
                <Home size={16} className="text-[#c4913a] shrink-0 max-[430px]:w-[13px] max-[430px]:h-[13px]" aria-hidden="true" />
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  aria-label="Property type"
                  className="bg-transparent text-sm max-[430px]:text-[12px] text-ink focus:outline-none w-full appearance-none cursor-pointer min-w-0"
                >
                  <option value="">All Types</option>
                  {typeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="text-ink-secondary shrink-0 pointer-events-none" aria-hidden="true" />
              </div>
            </div>
          </div>

          {/* Price Range field */}
          <div className="xl:flex-[1.5] xl:min-w-0">
            <div className="flex flex-col border border-surface xl:rounded-none rounded-xl px-3.5 py-3 min-h-[48px] focus-within:ring-2 focus-within:ring-primary focus-within:z-10 bg-white h-full max-[430px]:h-[56px] max-[430px]:py-1.5 max-[430px]:px-3 max-[430px]:justify-center">
              <span className="block text-[11px] font-semibold text-ink-secondary mb-1 max-[430px]:text-[10px] max-[430px]:text-gray-500 max-[430px]:mb-0.5">
                Price Range
              </span>
              <div className="flex items-center gap-1.5 max-[430px]:gap-1">
                <Tag size={16} className="text-[#c4913a] shrink-0 max-[430px]:w-[13px] max-[430px]:h-[13px]" aria-hidden="true" />
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  aria-label={rentAware ? 'Rent range' : 'Price range'}
                  className="bg-transparent text-sm max-[430px]:text-[12px] text-ink focus:outline-none w-full appearance-none cursor-pointer min-w-0"
                >
                  {PRICE_RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="text-ink-secondary shrink-0 pointer-events-none" aria-hidden="true" />
              </div>
            </div>
          </div>
          </div>

          {/* Search button */}
          <button
            type="submit"
            aria-label="Search properties"
            className="w-full xl:w-auto xl:ml-2 xl:self-center shrink-0 inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-sm font-semibold px-4 py-3.5 xl:py-2.5 xl:rounded-xl rounded-xl transition-colors whitespace-nowrap max-[430px]:h-11 max-[430px]:py-0"
          >
            <Search size={16} aria-hidden="true" />
            <span>Search Properties</span>
          </button>
        </div>
      </form>

      {/* ── Advanced Filters row (mobile only) ───────────────────────────────
          Collapsed by default. Expands to the remaining category tabs so every
          existing filter option stays reachable on mobile; hidden ≥431px. */}
      <div className="hidden max-[430px]:block px-3 pb-3">
          <button
          type="button"
          onClick={() => setAdvancedOpen((open) => !open)}
          aria-expanded={advancedOpen}
          aria-controls="hero-advanced-filters"
          className="w-full h-[38px] flex items-center justify-center gap-1.5 rounded-xl border border-surface text-sm font-medium text-primary hover:text-primary-hover transition-colors"
        >
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={advancedOpen ? 'rotate-180 transition-transform' : 'transition-transform'}
          />
          <span>Advanced Filters</span>
        </button>
        {advancedOpen && (
          <div id="hero-advanced-filters" className="grid grid-cols-2 gap-1.5 pt-2">
            {categoryTabs.slice(3).map(({ key, label, icon: Icon }) => {
              const isActive = activeCategory === key;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleTabClick(key)}
                  className={[
                    'inline-flex items-center justify-center gap-1.5 h-[38px] px-2 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-ink-secondary border border-surface hover:text-primary hover:bg-surface',
                  ].join(' ')}
                >
                  <Icon size={14} aria-hidden="true" className={isActive ? 'text-white' : 'text-brand-gold'} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
