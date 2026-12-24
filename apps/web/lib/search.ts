/**
 * Client-side search API utilities.
 * Builds query strings, calls the backend, and parses the response.
 */

export interface SearchFilters {
  q?: string;
  category?: string;
  county?: string;
  subArea?: string;
  type?: string;
  minPrice?: string;
  maxPrice?: string;
  bedrooms?: string;
  bathrooms?: string;
  furnished?: string;
  condition?: string;
  amenities?: string[];
  isVerified?: string;
  isNewDevelopment?: string;
  advertiserType?: string;
  sort?: string;
  page?: string;
}

export interface SearchHit {
  id: string;
  slug: string;
  title: string;
  category: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  locality: string;
  subArea: string | null;
  propertyType: string | null;
  transactionType: string | null;
  furnished: string | null;
  condition: string | null;
  amenities: string[];
  bedrooms: number | null;
  bathrooms: number | null;
  floorAreaValue: string | null;
  floorAreaUnit: string | null;
  landSizeValue: string | null;
  landSizeUnit: string | null;
  isVerified: boolean;
  isNewDevelopment: boolean;
  advertiserType: 'OWNER' | 'AGENT';
  imageUrl: string;
  publishedAt: string | null;
}

export interface SearchResult {
  q: string;
  sort: string;
  page: number;
  pageSize: number;
  total: number;
  estimatedTotalHits: number;
  hits: SearchHit[];
}

function getApiBase(): string {
  if (typeof window !== 'undefined') {
    // Client side: use env variable if set, otherwise infer from window.location
    const fromEnv = process.env.NEXT_PUBLIC_API_URL;
    if (fromEnv) return fromEnv.replace(/\/$/, '');
    // Fall back to same-origin proxy (/api/v1 rewrite or similar)
    return '/api/v1';
  }
  return process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:4000/api/v1';
}

export function buildSearchParams(filters: SearchFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q) params.set('q', filters.q);
  if (filters.category) params.set('category', filters.category);
  if (filters.county) params.set('county', filters.county);
  if (filters.subArea) params.set('subArea', filters.subArea);
  // `type` from the UI maps to `propertyType` on the API
  if (filters.type) params.set('propertyType', filters.type);
  if (filters.minPrice) params.set('minPrice', filters.minPrice);
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice);
  if (filters.bedrooms) params.set('bedrooms', filters.bedrooms);
  if (filters.bathrooms) params.set('bathrooms', filters.bathrooms);
  if (filters.furnished) params.set('furnished', filters.furnished);
  if (filters.condition) params.set('condition', filters.condition);
  if (filters.amenities?.length) {
    params.set('amenities', filters.amenities.join(','));
  }
  if (filters.isVerified) params.set('isVerified', filters.isVerified);
  if (filters.isNewDevelopment) params.set('isNewDevelopment', filters.isNewDevelopment);
  if (filters.advertiserType) params.set('advertiserType', filters.advertiserType);
  if (filters.sort) params.set('sort', filters.sort);
  if (filters.page) params.set('page', filters.page);
  params.set('pageSize', '20');
  return params;
}

export async function fetchSearchResults(filters: SearchFilters): Promise<SearchResult> {
  const params = buildSearchParams(filters);
  const url = `${getApiBase()}/listings/search?${params.toString()}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Search failed: ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<SearchResult>;
}

/** Map URL search params (from Next.js searchParams or URLSearchParams) to SearchFilters */
export function paramsToFilters(params: Record<string, string>): SearchFilters {
  return {
    q: params.q,
    category: params.category,
    county: params.county,
    subArea: params.subArea,
    type: params.type,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    bedrooms: params.bedrooms,
    bathrooms: params.bathrooms,
    furnished: params.furnished,
    condition: params.condition,
    amenities: params.amenities ? params.amenities.split(',').filter(Boolean) : undefined,
    isVerified: params.isVerified,
    isNewDevelopment: params.isNewDevelopment,
    advertiserType: params.advertiserType,
    sort: params.sort || 'recent',
    page: params.page || '1',
  };
}
