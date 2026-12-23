import type { PropertyCardProps } from '../components/property/PropertyCard';
import { findPropertyType, matchesPropertyType } from './propertyTypes';

export interface FilterCriteria {
  selectedCategory?: string;
  selectedCounty?: string;
  selectedSubArea?: string;
  selectedPropertyType?: string;
  minPrice?: string;
  maxPrice?: string;
  minBedrooms?: string;
}

export function filterListings(
  listings: PropertyCardProps[],
  filters: FilterCriteria,
): PropertyCardProps[] {
  const {
    selectedCategory,
    selectedCounty,
    selectedSubArea,
    selectedPropertyType,
    minPrice,
    maxPrice,
    minBedrooms,
  } = filters;
  // Resolve once outside the loop; unknown values narrow nothing so stale URLs
  // keep rendering results.
  const propertyTypeOption = selectedPropertyType
    ? findPropertyType(selectedPropertyType)
    : undefined;

  return listings.filter((listing) => {
    if (selectedCategory && listing.category !== selectedCategory) return false;

    if (selectedCounty) {
      if (!listing.county) return false;
      if (listing.county.toLowerCase() !== selectedCounty.toLowerCase()) return false;
    }

    if (selectedSubArea) {
      const candidates = [listing.subArea, listing.locality].filter(Boolean) as string[];
      if (!candidates.some((c) => c.toLowerCase() === selectedSubArea.toLowerCase())) return false;
    }

    if (propertyTypeOption && !matchesPropertyType(listing.title, propertyTypeOption)) return false;

    if (minPrice) {
      const price = Number(listing.priceAmount);
      if (!isNaN(price) && price < Number(minPrice)) return false;
    }

    if (maxPrice) {
      const price = Number(listing.priceAmount);
      if (!isNaN(price) && price > Number(maxPrice)) return false;
    }

    if (minBedrooms && minBedrooms !== '') {
      const min = minBedrooms === '5+' ? 5 : Number(minBedrooms);
      const beds = listing.bedrooms ?? 0;
      if (beds < min) return false;
    }

    return true;
  });
}
