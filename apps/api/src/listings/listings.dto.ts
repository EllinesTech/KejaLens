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
    county: z.string().trim().optional(),
    bedrooms: z.coerce.number().int().positive().optional(),
    lat: z.coerce.number().optional(),
    lng: z.coerce.number().optional(),
    radiusKm: z.coerce.number().positive().default(10),
  })
  .refine((data) => (data.lat === undefined) === (data.lng === undefined), {
    message: 'lat and lng must be provided together',
  });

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

const transactionTypeValues = ['BUY', 'RENT', 'SHORT_STAY', 'COMMERCIAL', 'LAND', 'DEVELOPMENT'] as const;

function categoryFromTransactionType(value: (typeof transactionTypeValues)[number]): (typeof propertyCategoryValues)[number] {
  switch (value) {
    case 'BUY': return 'SALE';
    case 'RENT': return 'RENTAL';
    case 'SHORT_STAY': return 'SHORT_STAY';
    case 'COMMERCIAL': return 'COMMERCIAL';
    case 'LAND': return 'LAND';
    case 'DEVELOPMENT': return 'DEVELOPMENT';
  }
}

export const createListingBodySchema = z.object({
  title: z.string().trim().min(10).max(150),
  description: z.string().trim().min(20).max(5000),
  category: z.enum(propertyCategoryValues).optional(),
  transactionType: z.enum(transactionTypeValues).optional(),
  propertyType: z.string().trim().max(80).optional(),
  priceAmount: z.coerce.number().nonnegative(),
  currency: z.string().trim().min(3).max(3).default('KES'),
  county: z.string().trim().min(1),
  locality: z.string().trim().optional(),
  addressLabel: z.string().trim().optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  bathrooms: z.coerce.number().int().min(0).max(50).optional(),
  floorAreaValue: z.coerce.number().positive().optional(),
  floorAreaUnit: z.enum(['SQM', 'SQFT']).optional(),
  furnishedStatus: z.enum(furnishedStatusValues).optional(),
  condition: z.enum(['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_WORK', 'NEEDS_RENOVATION']).optional(),
  amenities: z.array(z.string().trim().min(1)).default([]),
  availableFrom: z.string().trim().optional(),
  leaseDurationMonths: z.coerce.number().int().positive().optional(),
  guestCapacity: z.coerce.number().int().positive().optional(),
  isNewDevelopment: z.boolean().optional(),
  isOffPlan: z.boolean().optional(),
  mediaRefs: z.array(z.string()).default([]),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
}).superRefine((data, ctx) => {
  const category = data.category ?? (data.transactionType ? categoryFromTransactionType(data.transactionType) : undefined);
  if (!category) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'category or transactionType is required', path: ['category'] });
  }
}).transform((data) => ({
  ...data,
  category: data.category ?? (data.transactionType ? categoryFromTransactionType(data.transactionType) : 'RENTAL'),
}));

// Update schema: all fields optional. Status is admin-controlled only (handled in service).
export const updateListingBodySchema = z.object({
  title: z.string().trim().min(10).max(150).optional(),
  description: z.string().trim().min(20).max(5000).optional(),
  category: z.enum(propertyCategoryValues).optional(),
  transactionType: z.enum(transactionTypeValues).optional(),
  propertyType: z.string().trim().max(80).optional(),
  priceAmount: z.coerce.number().nonnegative().optional(),
  currency: z.string().trim().min(3).max(3).optional(),
  county: z.string().trim().min(1).optional(),
  locality: z.string().trim().optional(),
  addressLabel: z.string().trim().optional(),
  bedrooms: z.coerce.number().int().min(0).max(50).optional(),
  bathrooms: z.coerce.number().int().min(0).max(50).optional(),
  floorAreaValue: z.coerce.number().positive().optional(),
  floorAreaUnit: z.enum(['SQM', 'SQFT']).optional(),
  furnishedStatus: z.enum(furnishedStatusValues).optional(),
  condition: z.enum(['NEW', 'EXCELLENT', 'GOOD', 'FAIR', 'NEEDS_WORK', 'NEEDS_RENOVATION']).optional(),
  amenities: z.array(z.string().trim().min(1)).optional(),
  availableFrom: z.string().trim().optional(),
  leaseDurationMonths: z.coerce.number().int().positive().optional(),
  guestCapacity: z.coerce.number().int().positive().optional(),
  isNewDevelopment: z.boolean().optional(),
  isOffPlan: z.boolean().optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  status: z.enum(listingStatusValues).optional(),
});

export type ListListingsQuery = z.output<typeof listListingsQuerySchema>;
export type SearchListingsQuery = z.output<typeof searchListingsQuerySchema>;
export type CreateListingBody = z.output<typeof createListingBodySchema>;
export type UpdateListingBody = z.output<typeof updateListingBodySchema>;

// ── Media upload DTOs (task 5.11) ───────────────────────────────────────────

const ALLOWED_MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'video/mp4',
] as const;

const IMAGE_MAX_BYTES = 15_728_640; // 15 MB
const VIDEO_MAX_BYTES = 524_288_000; // 500 MB
// Objects above this cap receive SKIPPED_TOO_LARGE after confirm and are never
// served publicly. Reject them early at presign so the uploader learns immediately.
export const CLAMAV_SCAN_CAP_BYTES = 100 * 1024 * 1024; // 100 MB (matches CLAMAV_MAX_SCAN_BYTES default)

export const presignMediaBodySchema = z
  .object({
    listingId: z.string().min(1),
    filename: z.string().min(1).max(255),
    mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
    sizeBytes: z.number().int().positive(),
  })
  .superRefine((data, ctx) => {
    const limit = data.mimeType === 'video/mp4' ? VIDEO_MAX_BYTES : IMAGE_MAX_BYTES;
    if (data.sizeBytes > limit) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_big,
        maximum: limit,
        type: 'number',
        inclusive: true,
        message: `File exceeds the ${limit / (1024 * 1024)} MB limit for ${data.mimeType}.`,
      });
    }
    // Reject at presign when the file exceeds the ClamAV scan cap; confirming
    // such an upload would leave the image permanently SKIPPED_TOO_LARGE and
    // invisible on all read paths until an operator intervenes.
    if (data.sizeBytes > CLAMAV_SCAN_CAP_BYTES) {
      ctx.addIssue({
        code: z.ZodIssueCode.too_big,
        maximum: CLAMAV_SCAN_CAP_BYTES,
        type: 'number',
        inclusive: true,
        message: `File exceeds the ${CLAMAV_SCAN_CAP_BYTES / (1024 * 1024)} MB ClamAV scan cap and cannot be accepted.`,
      });
    }
  });

export const confirmMediaBodySchema = z.object({
  listingId: z.string().min(1),
  storageKey: z.string().min(1),
  mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().positive(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  sortOrder: z.number().int().nonnegative().optional(),
});

export type PresignMediaBody = z.output<typeof presignMediaBodySchema>;
export type ConfirmMediaBody = z.output<typeof confirmMediaBodySchema>;

/**
 * Public enquiry body — shared by POST /listings/:id/enquiry and the Ellinea
 * create_enquiry AI tool so both paths apply identical validation.
 */
export const enquiryBodySchema = z.object({
  message: z.string().min(1).max(2000),
  senderEmail: z.string().email(),
  senderPhone: z.string().optional(),
});
export type EnquiryBody = z.output<typeof enquiryBodySchema>;
