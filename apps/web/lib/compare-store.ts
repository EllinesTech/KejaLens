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
          if (state.properties.length >= 3) return state;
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
    { name: 'kejalens-compare' },
  ),
);
