'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  MapPin,
  ChevronDown,
  Search,
  Home,
  Key,
  Map,
  Building2,
  Calendar,
  Layers,
} from 'lucide-react';

// ── Category cards ────────────────────────────────────────────────────────────

const categoryCards = [
  { label: 'Houses for Rent', href: '/rent',         icon: Home },
  { label: 'For Sale',        href: '/buy',          icon: Key },
  { label: 'Land',            href: '/land',         icon: Map },
  { label: 'Commercial',      href: '/commercial',   icon: Building2 },
  { label: 'Short Stay',      href: '/short-stay',   icon: Calendar },
  { label: 'Developments',    href: '/developments', icon: Layers },
];

// ── Property type dropdown options ────────────────────────────────────────────

const propertyTypes = [
  { label: 'All Types', value: '' },
  { label: 'Rent',       value: 'rent' },
  { label: 'Buy',        value: 'buy' },
  { label: 'Land',       value: 'land' },
  { label: 'Commercial', value: 'commercial' },
  { label: 'Short Stay', value: 'short-stay' },
  { label: 'Developments', value: 'developments' },
];

const CATEGORY_PARAM: Record<string, string> = {
  rent: 'RENTAL',
  buy: 'SALE',
  land: 'LAND',
  commercial: 'COMMERCIAL',
  'short-stay': 'SHORT_STAY',
  developments: 'DEVELOPMENT',
};
// ── Component ─────────────────────────────────────────────────────────────────

export function HeroSearchWidget() {
  const router = useRouter();
  const [location, setLocation] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (location.trim()) params.set('county', location.trim());
    if (propertyType) params.set('category', CATEGORY_PARAM[propertyType]);
    const qs = params.toString();
    if (propertyType) {
      router.push(`/${propertyType}${qs ? `?${qs}` : ''}`);
    } else {
      router.push(`/explore${qs ? `?${qs}` : ''}`);
    }
  }

  function handleCategoryClick(href: string, label: string) {
    setActiveCategory(label);
    router.push(href);
  }

  return (
    <div className="flex flex-col items-center gap-5 w-full">
      {/* ── Search card ──────────────────────────────────────────────────────── */}
      <form
        onSubmit={handleSearch}
        className="w-full max-w-2xl bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-white/60 p-2 flex flex-col sm:flex-row items-stretch gap-0"
        aria-label="Property search"
      >
        {/* Location field */}
        <label className="flex-1 flex items-center gap-2.5 px-4 py-3 cursor-text">
          <MapPin size={18} className="text-primary shrink-0" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted leading-none mb-0.5">
              Where?
            </span>
            <input
              type="text"
              name="q"
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="County, town or area…"
              className="bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none w-full"
            />
          </div>
        </label>

        {/* Divider: horizontal on mobile (between stacked fields), vertical on sm+ */}
        <div className="sm:hidden h-px bg-surface mx-4" aria-hidden="true" />
        <div className="hidden sm:block w-px bg-surface self-stretch my-2" aria-hidden="true" />

        {/* Property type field */}
        <label className="flex-1 flex items-center gap-2.5 px-4 py-3 cursor-pointer">
          <ChevronDown size={18} className="text-primary shrink-0" />
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted leading-none mb-0.5">
              What?
            </span>
            <select
              name="type"
              value={propertyType}
              onChange={e => setPropertyType(e.target.value)}
              className="bg-transparent text-sm text-ink focus:outline-none w-full appearance-none cursor-pointer"
            >
              {propertyTypes.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </label>

        {/* Search button */}
        <button
          type="submit"
          className="shrink-0 flex items-center justify-center gap-2 bg-[#14532d] hover:bg-[#166534] text-white text-sm font-semibold px-6 py-3.5 rounded-xl transition-all duration-200 hover:shadow-[0_4px_20px_rgba(20,83,45,0.5)] sm:m-1 mt-1 sm:mt-0"
          aria-label="Search properties"
        >
          <Search size={16} />
          <span>Search</span>
        </button>
      </form>

      {/* ── Category icon cards ───────────────────────────────────────────────── */}
      <div
        className="w-full flex gap-3 overflow-x-auto pb-1 scrollbar-hide justify-start sm:justify-center"
        role="list"
        aria-label="Browse by category"
      >
        {categoryCards.map(({ label, href, icon: Icon }) => {
          const isActive = activeCategory === label;
          return (
            <button
              key={href}
              type="button"
              role="listitem"
              onClick={() => handleCategoryClick(href, label)}
              className={[
                'shrink-0 flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl border transition-all duration-200 cursor-pointer',
                'min-w-[80px]',
                isActive
                  ? 'bg-[#14532d] border-[#14532d] text-white shadow-lg'
                  : 'bg-white/85 backdrop-blur-sm border-white/50 text-ink hover:bg-white hover:border-[#14532d] hover:shadow-md hover:-translate-y-0.5',
              ].join(' ')}
              aria-pressed={isActive}
            >
              <Icon
                size={20}
                className={isActive ? 'text-white' : 'text-primary'}
                aria-hidden="true"
              />
              <span className={`text-[11px] font-medium text-center leading-tight ${isActive ? 'text-white' : 'text-ink'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
