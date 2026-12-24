import { z } from 'zod';

// Values must mirror the Prisma enums ListingStatus / PropertyCategory /
// FurnishedStatus / PropertyCondition.
const listingStatusValues = [
  'DRAFT',
  'SUBMITTED',
  'PENDING_REVIEW',
  'APPROVED',
  'PUBLISHED',
  'PAUSED',
  'SUSPENDED',
  'REJECTED',
  'ARCHIVED',
  'EXPIRED',
  'SOLD',
  'LET',
] as const;

const propertyCategoryValues = [
  'RENTAL',
  'SALE',
  'LAND',
  'COMMERCIAL',
  'SHORT_STAY',
  'DEVELOPMENT',
] as const;

const furnishedStatusValues = ['UNFURNISHED', 'SEMI_FURNISHED', 'FURNISHED'] as const;

const propertyConditionValues = [
  'NEW',
  'EXCELLENT',
  'GOOD',
  'FAIR',
  'NEEDS_WORK',
] as const;

const sortValues = ['recent', 'price_asc', 'price_desc', 'relevant'] as const;

/** Accept `?x=true|false|1|0` and coerce to a boolean; anything else is ignored. */
const booleanParam = z
  .union([z.enum(['true', 'false', '1', '0']), z.literal(''), z.boolean()])
  .optional()
  .transform((value) => {
    if (value === 'true' || value === true || value === '1') return true;
    if (value === 'false' || value === false || value === '0') return false;
    return undefined;
  });

/** Accept `amenities=Pool,Garden` or `amenities=Pool&amenities=Garden`. */
const amenitiesParam = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((value) => {
    if (!value) return undefined;
    const list = (Array.isArray(value) ? value : [value])
      .flatMap((entry) => entry.split(','))
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    return list.length > 0 ? list : undefined;
  });

export const listListingsQuerySchema = z
  .object({
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(50).default(20),
    category: z.enum(propertyCategoryValues).optional(),
    county: z
      .string()
      .trim()
      .optional(),
    bedrooms: z.coerce.number().int().positive().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    radiusKm: z.coerce.number().positive().default(10),
  })
  .refine((data) => (data.lat === undefined) === (data.lng === undefined), {
    message: 'lat and lng must be provided together',
  });

/**
 * Public search query contract. Every accepted parameter is optional; an
 * empty query performs an unfiltered browse of published, non-expired
 * listings. See apps/web/lib/SEARCH_PARAMS.md for the browser-side contract.
 */
export const searchListingsQuerySchema = z
  .object({
    q: z.string().trim().optional(),
    category: z.enum(propertyCategoryValues).optional(),
    transactionType: z.string().trim().optional(),
    propertyType: z.string().trim().optional(),
    county: z.string().trim().optional(),
    subArea: z.string().trim().optional(),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    bedrooms: z.coerce.number().int().positive().optional(),
    bathrooms: z.coerce.number().int().positive().optional(),
    furnished: z.enum(furnishedStatusValues).optional(),
    condition: z.enum(propertyConditionValues).optional(),
    amenities: amenitiesParam,
    advertiserType: z.enum(['OWNER', 'AGENT']).optional(),
    isVerified: booleanParam,
    isNewDevelopment: booleanParam,
    floorAreaMin: z.coerce.number().nonnegative().optional(),
    floorAreaMax: z.coerce.number().nonnegative().optional(),
    landSizeMin: z.coerce.number().nonnegative().optional(),
    landSizeMax: z.coerce.number().nonnegative().optional(),
    availableFrom: z.coerce.date().optional(),
    leaseDurationMonths: z.coerce.number().int().positive().optional(),
    guestCapacity: z.coerce.number().int().positive().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    radiusKm: z.coerce.number().positive().default(10),
    page: z.coerce.number().int().positive().default(1),
    pageSize: z.coerce.number().int().positive().max(50).default(20),
    sort: z.enum(sortValues).default('relevant'),
  })
  .refine((data) => (data.lat === undefined) === (data.lng === undefined), {
    message: 'lat and lng must be provided together',
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: 'minPrice must not exceed maxPrice' },
  );

export const createListingBodySchema = z.object({
  title: z.string().trim().min(8).max(120),
  description: z.string().trim().min(20).max(4000),
  category: z.enum(propertyCategoryValues),
  status: z.enum(listingStatusValues).default('DRAFT'),
  priceAmount: z.coerce.number().positive(),
  currency: z.string().trim().min(3).max(3).default('KES'),
  county: z.string().trim().min(1),
  locality: z
    .string()
    .trim()
    .optional(),
  addressLabel: z
    .string()
    .trim()
    .optional(),
  bedrooms: z.coerce.number().int().positive().optional(),
  bathrooms: z.coerce.number().int().positive().optional(),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

// partial() drops the create-side defaults and makes every field optional;
// publishedAt is never client-supplied — the service sets it on status transitions.
export const updateListingBodySchema = createListingBodySchema.partial();

export type ListListingsQuery = z.output<typeof listListingsQuerySchema>;
export type SearchListingsQuery = z.output<typeof searchListingsQuerySchema>;
export type CreateListingBody = z.output<typeof createListingBodySchema>;
export type UpdateListingBody = z.output<typeof updateListingBodySchema>;
