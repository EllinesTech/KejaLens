'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CompareProperty {
  id: string;
  slug: string;
  title: string;
  imageUrl: string;
  priceAmount: string;
  currency: 'KES';
  county: string;
  category: string;
  bedrooms?: number;
  bathrooms?: number;
  status: string;
}

interface CompareStore {
  properties: CompareProperty[];
  add: (property: CompareProperty) => void;
  remove: (id: string) => void;
  toggle: (property: CompareProperty) => void;
  clear: () => void;
  has: (id: string) => boolean;
}

export const useCompareStore = create<CompareStore>()(
  persist(
    (set, get) => ({
      properties: [],
      add: (property) =>
        set((state) => {
          if (state.properties.length >= 4) return state;
          if (state.properties.some((p) => p.id === property.id)) return state;
          return { properties: [...state.properties, property] };
        }),
      remove: (id) =>
        set((state) => ({ properties: state.properties.filter((p) => p.id !== id) })),
      toggle: (property) => {
        const store = get();
        if (store.has(property.id)) {
          store.remove(property.id);
        } else {
          store.add(property);
        }
      },
      clear: () => set({ properties: [] }),
      has: (id) => get().properties.some((p) => p.id === id),
    }),
    { name: 'kejalens_compare' },
  ),
);

// ─── Plain localStorage helpers (task 21.1) ──────────────────────────────────
// These read/write the same localStorage key so they stay in sync with the
// zustand store (zustand/persist serialises to the same key).

const LS_KEY = 'kejalens_compare';
const MAX_COMPARE = 4;

type PersistedState = { state?: { properties?: CompareProperty[] } };

function readIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PersistedState;
    return (parsed?.state?.properties ?? []).map((p) => p.id);
  } catch {
    return [];
  }
}

export function getCompareIds(): string[] {
  return readIds();
}

export function isInCompare(id: string): boolean {
  return readIds().includes(id);
}

export function addToCompare(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LS_KEY);
    const parsed: PersistedState = raw ? (JSON.parse(raw) as PersistedState) : {};
    const properties: CompareProperty[] = parsed?.state?.properties ?? [];
    if (properties.length >= MAX_COMPARE) return;
    if (properties.some((p) => p.id === id)) return;
    properties.push({ id, slug: '', title: '', imageUrl: '', priceAmount: '0', currency: 'KES', county: '', category: '', status: '' });
    localStorage.setItem(LS_KEY, JSON.stringify({ ...parsed, state: { ...parsed.state, properties } }));
  } catch {
    // ignore storage errors
  }
}

export function removeFromCompare(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return;
    const parsed: PersistedState = JSON.parse(raw) as PersistedState;
    const properties = (parsed?.state?.properties ?? []).filter((p) => p.id !== id);
    localStorage.setItem(LS_KEY, JSON.stringify({ ...parsed, state: { ...parsed.state, properties } }));
  } catch {
    // ignore storage errors
  }
}

