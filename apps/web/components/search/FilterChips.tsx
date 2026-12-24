'use client';

import React from 'react';
import { X } from 'lucide-react';
import type { SearchFilters } from '../../lib/search';

interface ChipDef {
  key: keyof SearchFilters;
  label: string;
  value: string;
}

const CATEGORY_LABELS: Record<string, string> = {
  RENTAL: 'Rent',
  SALE: 'Buy',
  LAND: 'Land',
  COMMERCIAL: 'Commercial',
  SHORT_STAY: 'Short Stay',
  DEVELOPMENT: 'Development',
};

const SORT_LABELS: Record<string, string> = {
  recent: 'Most Recent',
  price_asc: 'Price Low→High',
  price_desc: 'Price High→Low',
  relevant: 'Most Relevant',
};

const FURNISHED_LABELS: Record<string, string> = {
  FURNISHED: 'Furnished',
  SEMI_FURNISHED: 'Semi-Furnished',
  UNFURNISHED: 'Unfurnished',
};

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'New',
  EXCELLENT: 'Excellent',
  GOOD: 'Good',
  FAIR: 'Fair',
  NEEDS_WORK: 'Needs Work',
};

function buildChips(filters: SearchFilters): ChipDef[] {
  const chips: ChipDef[] = [];

  if (filters.category) {
    chips.push({ key: 'category', label: CATEGORY_LABELS[filters.category] ?? filters.category, value: filters.category });
  }
  if (filters.q) {
    chips.push({ key: 'q', label: `"${filters.q}"`, value: filters.q });
  }
  if (filters.county) {
    chips.push({ key: 'county', label: filters.county, value: filters.county });
  }
  if (filters.subArea) {
    chips.push({ key: 'subArea', label: filters.subArea, value: filters.subArea });
  }
  if (filters.type) {
    chips.push({ key: 'type', label: filters.type.replace(/-/g, ' '), value: filters.type });
  }
  if (filters.minPrice) {
    chips.push({ key: 'minPrice', label: `Min KES ${Number(filters.minPrice).toLocaleString()}`, value: filters.minPrice });
  }
  if (filters.maxPrice) {
    chips.push({ key: 'maxPrice', label: `Max KES ${Number(filters.maxPrice).toLocaleString()}`, value: filters.maxPrice });
  }
  if (filters.bedrooms) {
    chips.push({ key: 'bedrooms', label: `${filters.bedrooms}+ beds`, value: filters.bedrooms });
  }
  if (filters.bathrooms) {
    chips.push({ key: 'bathrooms', label: `${filters.bathrooms}+ baths`, value: filters.bathrooms });
  }
  if (filters.furnished) {
    chips.push({ key: 'furnished', label: FURNISHED_LABELS[filters.furnished] ?? filters.furnished, value: filters.furnished });
  }
  if (filters.condition) {
    chips.push({ key: 'condition', label: CONDITION_LABELS[filters.condition] ?? filters.condition, value: filters.condition });
  }
  for (const amenity of filters.amenities ?? []) {
    chips.push({ key: 'amenities', label: amenity, value: amenity });
  }
  if (filters.isVerified === 'true') {
    chips.push({ key: 'isVerified', label: 'Verified Only', value: 'true' });
  }
  if (filters.isNewDevelopment === 'true') {
    chips.push({ key: 'isNewDevelopment', label: 'New Development', value: 'true' });
  }
  if (filters.advertiserType) {
    chips.push({ key: 'advertiserType', label: filters.advertiserType === 'AGENT' ? 'Agent' : 'Owner', value: filters.advertiserType });
  }
  if (filters.sort && filters.sort !== 'recent') {
    chips.push({ key: 'sort', label: SORT_LABELS[filters.sort] ?? filters.sort, value: filters.sort });
  }

  return chips;
}

interface FilterChipsProps {
  filters: SearchFilters;
  onRemove: (key: keyof SearchFilters, value?: string) => void;
  onReset: () => void;
}

export function FilterChips({ filters, onRemove, onReset }: FilterChipsProps) {
  const chips = buildChips(filters);
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2" role="list" aria-label="Active filters">
      {chips.map((chip) => (
        <span
          key={`${chip.key}-${chip.value}`}
          role="listitem"
          className="inline-flex items-center gap-1.5 bg-primary/10 text-primary text-xs font-medium px-3 py-1.5 rounded-full"
        >
          {chip.label}
          <button
            type="button"
            aria-label={`Remove filter: ${chip.label}`}
            onClick={() => onRemove(chip.key, chip.value)}
            className="rounded-full hover:bg-primary/20 p-0.5 transition-colors"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </span>
      ))}
      <button
        type="button"
        onClick={onReset}
        className="text-xs font-medium text-ink-secondary hover:text-primary underline underline-offset-2"
      >
        Reset all
      </button>
    </div>
  );
}
