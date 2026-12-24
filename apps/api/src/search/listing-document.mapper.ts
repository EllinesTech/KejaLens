// Single seam between Prisma Listing rows and the Meilisearch-derived documents.
// Nothing outside apps/api/src/search may reference the meilisearch client directly.

/**
 * Minimal structural view of a Prisma Listing row needed to build a search
 * document. All extended listing fields (propertyType, transactionType, floor
 * area, furnished, condition, amenities, availability, verification and
 * development flags, expiry and publication timestamps) are optional so
 * structural test stubs and partial Prisma selects stay valid inputs.
 */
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
  /** Prisma names this column `sub_area` on the client surface. */
  subArea?: string | null;
  sub_area?: string | null;
  addressLabel: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  propertyType?: string | null;
  transactionType?: string | null;
  floorAreaValue?: DecimalLike | null;
  floorAreaUnit?: string | null;
  landSizeValue?: DecimalLike | null;
  landSizeUnit?: string | null;
  furnished?: string | null;
  condition?: string | null;
  amenities?: readonly string[] | null;
  availableFrom?: DateLike | null;
  leaseDurationMonths?: number | null;
  guestCapacity?: number | null;
  isNewDevelopment?: boolean | null;
  isOffPlan?: boolean | null;
  isVerified?: boolean | null;
  expiresAt?: DateLike | null;
  publishedAt?: DateLike | null;
  createdAt?: DateLike | null;
  /** Present ⇒ the advertiser acts as an agent/organisation rather than a private owner. */
  orgId?: string | null;
}

/** Structural stand-in for a Prisma Decimal (decimal.js keeps scale only via toFixed). */
interface DecimalLike {
  toString(): string;
  toFixed?(dp: number): string;
}

/** Structural stand-in for a Prisma DateTime column (Date or ISO string). */
export type DateLike = Date | string | null | undefined;

/** Render a Decimal column at its schema scale (2dp) so search documents stay canonical. */
function toFixedScale2(value: DecimalLike): string {
  return value.toFixed ? value.toFixed(2) : value.toString();
}

function toNumberOrNull(value: DecimalLike | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(toFixedScale2(value));
  return Number.isFinite(parsed) ? parsed : null;
}

function toEpochMillis(value: DateLike): number | null {
  if (value === null || value === undefined) return null;
  const ms = value instanceof Date ? value.getTime() : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Flat document stored in the Meilisearch `listings` index.
 *
 * Numeric mirroring rules (required for filterable/sortable attributes):
 * - priceAmount / floorAreaValue / landSizeValue are numeric for range filters
 *   and sorting; priceAmountDisplay keeps the canonical 2dp string.
 * - publishedAt / createdAt / expiresAt / availableFrom are epoch milliseconds.
 * - advertiserType derives OWNER (no organisation) vs AGENT (organisation-linked).
 */
export interface ListingDocument {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priceAmount: number;
  priceAmountDisplay: string;
  currency: string;
  county: string;
  locality: string | null;
  subArea: string | null;
  addressLabel: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  propertyType: string | null;
  transactionType: string | null;
  floorAreaValue: number | null;
  floorAreaUnit: string | null;
  landSizeValue: number | null;
  landSizeUnit: string | null;
  furnished: string | null;
  condition: string | null;
  amenities: string[];
  availableFrom: number | null;
  leaseDurationMonths: number | null;
  guestCapacity: number | null;
  isNewDevelopment: boolean;
  isOffPlan: boolean;
  isVerified: boolean;
  expiresAt: number | null;
  publishedAt: number | null;
  createdAt: number | null;
  advertiserType: 'OWNER' | 'AGENT';
}

export function toListingDocument(listing: ListingMapperInput): ListingDocument {
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    description: listing.description,
    category: listing.category,
    status: listing.status,
    priceAmount: toNumberOrNull(listing.priceAmount) ?? 0,
    priceAmountDisplay: toFixedScale2(listing.priceAmount),
    currency: listing.currency,
    county: listing.county,
    locality: listing.locality,
    subArea: listing.subArea ?? listing.sub_area ?? null,
    addressLabel: listing.addressLabel,
    bedrooms: listing.bedrooms,
    bathrooms: listing.bathrooms,
    propertyType: listing.propertyType ?? null,
    transactionType: listing.transactionType ?? null,
    floorAreaValue: toNumberOrNull(listing.floorAreaValue),
    floorAreaUnit: listing.floorAreaUnit ?? null,
    landSizeValue: toNumberOrNull(listing.landSizeValue),
    landSizeUnit: listing.landSizeUnit ?? null,
    furnished: listing.furnished ?? null,
    condition: listing.condition ?? null,
    amenities: [...(listing.amenities ?? [])],
    availableFrom: toEpochMillis(listing.availableFrom),
    leaseDurationMonths: listing.leaseDurationMonths ?? null,
    guestCapacity: listing.guestCapacity ?? null,
    isNewDevelopment: listing.isNewDevelopment ?? false,
    isOffPlan: listing.isOffPlan ?? false,
    isVerified: listing.isVerified ?? false,
    expiresAt: toEpochMillis(listing.expiresAt),
    publishedAt: toEpochMillis(listing.publishedAt),
    createdAt: toEpochMillis(listing.createdAt),
    advertiserType: listing.orgId ? 'AGENT' : 'OWNER',
  };
}
