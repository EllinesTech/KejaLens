'use client';

import React, { useState } from 'react';
import { Search } from 'lucide-react';

interface SearchBarProps {
  defaultValue?: string;
  action?: string;
  placeholder?: string;
}

export function SearchBar({
  defaultValue = '',
  action = '/properties',
  placeholder = 'Search by location, property type…',
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <form
      method="GET"
      action={action}
      className={[
        'flex items-center bg-white rounded-full shadow-md border transition-shadow duration-200',
        focused ? 'ring-2 ring-primary shadow-lg border-primary/30' : 'border-surface',
      ].join(' ')}
    >
      <label htmlFor="search-input" className="sr-only">
        Search properties
      </label>
      <input
        id="search-input"
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={placeholder}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="flex-1 bg-transparent px-5 py-3.5 text-sm text-ink placeholder:text-muted focus:outline-none rounded-l-full"
      />
      <button
        type="submit"
        aria-label="Search properties"
        className="shrink-0 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white text-sm font-medium px-6 py-3.5 rounded-full transition-colors duration-150 m-1"
      >
        <Search size={16} />
        <span className="hidden sm:inline">Search</span>
      </button>
    </form>
  );
}
