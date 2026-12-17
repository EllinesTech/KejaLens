// Single seam between Prisma Listing rows and the Meilisearch-derived documents.
// Nothing outside apps/api/src/search may reference the meilisearch client directly.

/** Minimal structural view of a Prisma Listing row needed to build a search document. */
export interface ListingMapperInput {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  status: string;
  /** Prisma Decimal (or anything stringifiable). */
  priceAmount: DecimalLike;
  currency: string;
  county: string;
  locality: string | null;
  addressLabel: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landSizeValue?: DecimalLike | null;
  landSizeUnit?: string | null;
}

/** Structural stand-in for a Prisma Decimal (decimal.js keeps scale only via toFixed). */
interface DecimalLike {
  toString(): string;
  toFixed?(dp: number): string;
}
/** Render a Decimal column at its schema scale (2dp) so search documents stay canonical. */
function toFixedScale2(value: DecimalLike): string {
  return value.toFixed ? value.toFixed(2) : value.toString();
}
/** Flat document stored in the Meilisearch `listings` index. */
export interface ListingDocument {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priceAmount: string;
  currency: string;
  county: string;
  locality: string | null;
  addressLabel: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landSizeValue: string | null;
  landSizeUnit: string | null;
}

export function toListingDocument(listing: ListingMapperInput): ListingDocument {
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    status: listing.status,
    priceAmount: toFixedScale2(listing.priceAmount),
    currency: listing.currency,
    county: listing.county,
    locality: listing.locality,
    addressLabel: listing.addressLabel,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    landSizeValue:
      listing.landSizeValue === null || listing.landSizeValue === undefined
        ? null
        : toFixedScale2(listing.landSizeValue),
    landSizeUnit: listing.landSizeUnit ?? null,
  };
}
