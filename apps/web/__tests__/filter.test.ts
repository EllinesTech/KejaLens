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
  {
    id: '5',
    slug: 'holiday-home-nyali-mombasa',
    title: 'Holiday Home, Nyali, Mombasa',
    imageUrl: '/img/5.jpg',
    category: 'SHORT_STAY',
    priceAmount: '9500',
    currency: 'KES',
    county: 'Mombasa',
    locality: 'Nyali',
    bedrooms: 3,
    bathrooms: 2,
    status: 'PUBLISHED',
  },
];

describe('filterListings', () => {
  it('no filters returns all listings', () => {
    expect(filterListings(fixtures, {})).toHaveLength(5);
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
  it('propertyType apartments keeps only the apartment-titled fixture', () => {
    const result = filterListings(fixtures, { selectedPropertyType: 'apartments' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });
  it('propertyType mansions keeps the Karen house fixture', () => {
    const result = filterListings(fixtures, { selectedPropertyType: 'mansions' });
    const ids = result.map((l) => l.id);
    expect(ids).toContain('2');
    expect(ids).not.toContain('1');
    expect(ids).not.toContain('3');
    expect(ids).not.toContain('4');
  });
  it('unknown propertyType narrows nothing so stale URLs keep rendering', () => {
    expect(filterListings(fixtures, { selectedPropertyType: 'does-not-exist' })).toHaveLength(5);
  });
  it('short-stay category keeps the holiday home fixture', () => {
    const result = filterListings(fixtures, { selectedCategory: 'SHORT_STAY' });
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('5');
  });
});
