'use client';
import React, { useState, useEffect } from 'react';
import { COUNTY_NAMES, getSubAreas } from '../../lib/counties';
import { getCustomAreas } from '../../lib/customAreas';

type PropertyCategory = 'RENTAL' | 'SALE' | 'LAND' | 'COMMERCIAL' | 'SHORT_STAY' | 'DEVELOPMENT';

const categoryOptions: { value: PropertyCategory; label: string }[] = [
  { value: 'RENTAL', label: 'Rent' },
  { value: 'SALE', label: 'Buy / Sale' },
  { value: 'LAND', label: 'Land' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'SHORT_STAY', label: 'Short Stay' },
  { value: 'DEVELOPMENT', label: 'Development' },
];

export interface FilterValues {
  selectedCategory: PropertyCategory | '';
  selectedCounty: string;
  selectedSubArea: string;
  /** Property-type URL token (lib/propertyTypes.ts); '' applies no narrowing. */
  selectedPropertyType: string;
  minPrice: string;
  maxPrice: string;
  minBedrooms: string;
}

interface FilterPanelProps extends FilterValues {
  onChange: (updated: Partial<FilterValues>) => void;
}

/** Apply the current FilterPanel selections to a list of properties. */
export function applyFilters<
  T extends {
    category: PropertyCategory;
    county?: string;
    locality?: string;
    subArea?: string;
    priceAmount: string;
    bedrooms?: number;
  },
>(properties: T[], filters: FilterValues): T[] {
  const minPrice = Number(filters.minPrice);
  const maxPrice = Number(filters.maxPrice);
  const minBedrooms = Number(filters.minBedrooms.replace('+', ''));

  return properties.filter((p) => {
    if (filters.selectedCategory && p.category !== filters.selectedCategory) return false;
    if (filters.selectedCounty && p.county !== filters.selectedCounty) return false;
    if (
      filters.selectedSubArea &&
      p.subArea !== filters.selectedSubArea &&
      p.locality !== filters.selectedSubArea
    )
      return false;
    if (minPrice > 0 && Number(p.priceAmount) < minPrice) return false;
    if (maxPrice > 0 && Number(p.priceAmount) > maxPrice) return false;
    if (minBedrooms > 0 && (p.bedrooms ?? 0) < minBedrooms) return false;
    return true;
  });
}

export function FilterPanel({
  selectedCategory,
  selectedCounty,
  selectedSubArea,
  minPrice,
  maxPrice,
  minBedrooms,
  onChange,
}: FilterPanelProps) {
  const subAreas = getSubAreas(selectedCounty);

  // Community-added areas — loaded client-side only to avoid SSR issues
  const [communityAreas, setCommunityAreas] = useState<string[]>([]);

  useEffect(() => {
    setCommunityAreas(getCustomAreas(selectedCounty));
  }, [selectedCounty]);

  return (
    <aside className="flex flex-col gap-6 bg-white rounded-2xl border border-surface p-5 shadow-sm">
      {/* Category */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-3">Property Type</h3>
        <ul className="flex flex-col gap-2">
          {categoryOptions.map(({ value, label }) => (
            <li key={value}>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCategory === value}
                  onChange={(e) => onChange({ selectedCategory: e.target.checked ? value : '' })}
                  className="h-4 w-4 rounded border-muted text-primary focus:ring-primary"
                />
                <span className="text-sm text-ink-secondary">{label}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {/* County */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-3">County</h3>
        <select
          value={selectedCounty}
          onChange={(e) => onChange({ selectedCounty: e.target.value, selectedSubArea: '' })}
          className="w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="">All counties</option>
          {COUNTY_NAMES.map((county) => (
            <option key={county} value={county}>
              {county}
            </option>
          ))}
        </select>

        {/* Sub-area selector — shown when a county with known sub-areas is selected */}
        {(subAreas.length > 0 || communityAreas.length > 0) && (
          <select
            value={selectedSubArea ?? ''}
            onChange={(e) => onChange({ selectedSubArea: e.target.value })}
            className="mt-2 w-full rounded-lg border border-surface px-3 py-2.5 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="">All areas in {selectedCounty}</option>
            {subAreas.length > 0 && (
              <optgroup label="Official Areas">
                {subAreas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </optgroup>
            )}
            {communityAreas.length > 0 && (
              <optgroup label="Community Added">
                {communityAreas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        )}
      </div>

      {/* Price range */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-3">Price Range (KES)</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min"
            value={minPrice}
            onChange={(e) => onChange({ minPrice: e.target.value })}
            className="w-full rounded-lg border border-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
          <span className="text-muted text-sm shrink-0">–</span>
          <input
            type="number"
            min={0}
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => onChange({ maxPrice: e.target.value })}
            className="w-full rounded-lg border border-surface px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Bedrooms */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-3">Min Bedrooms</h3>
        <div className="flex items-center gap-2 flex-wrap">
          {['', '1', '2', '3', '4', '5+'].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => onChange({ minBedrooms: val })}
              className={[
                'px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors',
                minBedrooms === val
                  ? 'bg-primary text-white border-primary'
                  : 'border-surface text-ink-secondary hover:border-primary hover:text-primary',
              ].join(' ')}
            >
              {val === '' ? 'Any' : val}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
