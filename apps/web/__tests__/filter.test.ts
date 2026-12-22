import { describe, it, expect } from 'vitest';
import { filterListings } from '../lib/filter';
import type { PropertyCardProps } from '../components/property/PropertyCard';

const fixtures: PropertyCardProps[] = [
  {
    id: '1',
    slug: 'apt-westlands-nairobi',
    title: '3-Bedroom Apartment in Westlands',
    imageUrl: '/img/1.jpg',
    category: 'RENTAL',
    priceAmount: '85000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Westlands',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
  {
    id: '2',
    slug: 'house-karen-nairobi',
    title: '4-Bedroom House in Karen',
    imageUrl: '/img/2.jpg',
    category: 'RENTAL',
    priceAmount: '180000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Karen',
    bedrooms: 4,
    bathrooms: 3,
    status: 'PUBLISHED',
  },
  {
    id: '3',
    slug: 'land-limuru-kiambu',
    title: '5-Acre Land, Limuru',
    imageUrl: '/img/3.jpg',
    category: 'LAND',
    priceAmount: '12000000',
    currency: 'KES',
    county: 'Kiambu',
    locality: 'Limuru',
    status: 'PUBLISHED',
  },
  {
    id: '4',
    slug: 'studio-kilimani-nairobi',
    title: 'Studio, Kilimani',
    imageUrl: '/img/4.jpg',
    category: 'RENTAL',
    priceAmount: '35000',
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kilimani',
    bedrooms: 1,
    bathrooms: 1,
    status: 'PUBLISHED',
  },
];

describe('filterListings', () => {
  it('no filters returns all listings', () => {
    expect(filterListings(fixtures, {})).toHaveLength(4);
  });

  it('county filter returns only matching county (case-insensitive)', () => {
    const result = filterListings(fixtures, { selectedCounty: 'nairobi' });
    expect(result).toHaveLength(3);
    result.forEach((l) => expect(l.county.toLowerCase()).toBe('nairobi'));
  });

  it('county + subArea returns only matching locality', () => {
    const result = filterListings(fixtures, {
      selectedCounty: 'Nairobi',
      selectedSubArea: 'westlands',
    });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  it('minBedrooms filters by bedrooms', () => {
    const result = filterListings(fixtures, { minBedrooms: '4' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('2');
  });

  it('price range filters correctly', () => {
    const result = filterListings(fixtures, { minPrice: '50000', maxPrice: '200000' });
    expect(result).toHaveLength(2);
    const ids = result.map((l) => l.id);
    expect(ids).toContain('1');
    expect(ids).toContain('2');
  });

  it('category filter', () => {
    const result = filterListings(fixtures, { selectedCategory: 'LAND' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('3');
  });
});
