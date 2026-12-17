import { z } from 'zod';

// Values must mirror the Prisma enums ListingStatus / PropertyCategory.
const listingStatusValues = [
  'DRAFT',
  'PENDING_REVIEW',
  'PUBLISHED',
  'PAUSED',
  'REJECTED',
  'ARCHIVED',
] as const;

const propertyCategoryValues = [
  'RENTAL',
  'SALE',
  'LAND',
  'COMMERCIAL',
  'SHORT_STAY',
  'DEVELOPMENT',
] as const;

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

export const searchListingsQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .min(1, 'q must be a non-empty search term'),
  limit: z.coerce.number().int().positive().default(20),
  offset: z.coerce.number().int().nonnegative().default(0),
});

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
