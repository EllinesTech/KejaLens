import { Injectable, NotFoundException } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { Listing, ListingStatus, Prisma, PropertyCategory } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { SearchService } from '../search/search.service';
import { toListingDocument } from '../search/listing-document.mapper';
import {
  CreateListingBody,
  ListListingsQuery,
  SearchListingsQuery,
  UpdateListingBody,
} from './listings.dto';

const SEED_ADVERTISER_EMAIL = 'seed@kejalens.internal';

const FALLBACK_COVER_IMAGE = '/images/properties/modern-house.jpg';
const RADIUS_CANDIDATE_CAP = 1000;

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'listing'}-${suffix}`;
}

/** Hydrated listing row: authoritative DB fields plus its cover photo. */
type HydratedListingRow = Prisma.ListingGetPayload<{
  include: {
    images: { where: { type: 'PHOTO' }; orderBy: { sortOrder: 'asc' }; take: number };
  };
}>;

/** Search hit shape returned by the public search endpoint. */
export interface SearchListingHit {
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

export interface SearchListingsResult {
  q: string;
  sort: string;
  page: number;
  pageSize: number;
  /** Reconciled total (Meilisearch estimate adjusted for hydration drop-off). */
  total: number;
  /** Raw Meilisearch estimate, exposed for UI display. */
  estimatedTotalHits: number;
  hits: SearchListingHit[];
}

@Injectable()
export class ListingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly searchService: SearchService,
  ) {}

  async findAll(query: ListListingsQuery): Promise<Listing[]> {
    if (query.lat !== undefined && query.lng !== undefined) {
      const { lat, lng, radiusKm, page, pageSize } = query;
      const offset = (page - 1) * pageSize;
      // PostGIS geography proximity: filter by ST_DWithin, order by KNN distance.
      // Always tagged-template parameters — never string concatenation.
      const rows = await this.prisma.$queryRaw<Listing[]>`
        SELECT * FROM "Listing"
        WHERE status = 'PUBLISHED'
          AND ST_DWithin(
            location,
            ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
            ${radiusKm} * 1000
          )
        ORDER BY location <-> ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
        LIMIT ${pageSize}
        OFFSET ${offset}`;
      return rows;
    }

    const where: Prisma.ListingWhereInput = { status: 'PUBLISHED' };
    if (query.category) {
      where.category = query.category;
    }
    if (query.county) {
      where.county = { contains: query.county, mode: 'insensitive' };
    }
    if (query.bedrooms !== undefined) {
      where.bedrooms = { gte: query.bedrooms };
    }

    return this.prisma.listing.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOneById(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    return listing;
  }

  async findOneBySlug(slug: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { slug } });
    if (!listing || listing.status !== 'PUBLISHED') {
      throw new NotFoundException(`Listing with slug "${slug}" not found`);
    }
    return listing;
  }

  async findPublishedById(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.findUnique({ where: { id } });
    if (!listing || listing.status !== 'PUBLISHED') {
      throw new NotFoundException(`Listing ${id} not found`);
    }
    return listing;
  }

  async createEnquiry(
    listingId: string,
    body: { message: string; senderEmail: string; senderPhone?: string },
  ) {
    return this.prisma.enquiry.create({
      data: {
        listingId,
        senderEmail: body.senderEmail,
        senderPhone: body.senderPhone ?? null,
        message: body.message,
      },
    });
  }

  async softDelete(id: string): Promise<Listing> {
    const listing = await this.prisma.listing.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
    await this.searchService.deleteListingDocument(listing.id);
    return listing;
  }

  async create(body: CreateListingBody): Promise<Listing> {
    const advertiser = await this.prisma.user.upsert({
      where: { email: SEED_ADVERTISER_EMAIL },
      update: {},
      create: {
        email: SEED_ADVERTISER_EMAIL,
        passwordHash: 'internal-seed-not-a-login',
        fullName: 'KejaLens Internal Seed',
        status: 'ACTIVE',
      },
    });

    const listing = await this.prisma.listing.create({
      data: {
        title: body.title,
        slug: slugifyTitle(body.title),
        description: body.description,
        category: body.category as PropertyCategory,
        status: body.status as ListingStatus,
        priceAmount: body.priceAmount,
        currency: body.currency,
        county: body.county,
        locality: body.locality ?? body.county,
        addressLabel: body.addressLabel ?? null,
        bedrooms: body.bedrooms ?? null,
        bathrooms: body.bathrooms ?? null,
        latitude: body.latitude,
        longitude: body.longitude,
        advertiserId: advertiser.id,
        publishedAt: body.status === 'PUBLISHED' ? new Date() : null,
      },
    });

    await this.setLocation(listing.id, body.longitude, body.latitude);
    await this.syncListingSearchDocument(listing);
    return listing;
  }

  async update(id: string, body: UpdateListingBody): Promise<Listing> {
    const existing = await this.prisma.listing.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Listing ${id} not found`);
    }

    const data: Prisma.ListingUpdateInput = {};
    if (body.title !== undefined) data.title = body.title;
    if (body.description !== undefined) data.description = body.description;
    if (body.category !== undefined) data.category = body.category as PropertyCategory;
    if (body.status !== undefined) {
      data.status = body.status as ListingStatus;
      if (body.status === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
        data.publishedAt = new Date();
      }
    }
    if (body.priceAmount !== undefined) data.priceAmount = body.priceAmount;
    if (body.currency !== undefined) data.currency = body.currency;
    if (body.county !== undefined) data.county = body.county;
    if (body.locality !== undefined) data.locality = body.locality;
    if (body.addressLabel !== undefined) data.addressLabel = body.addressLabel ?? null;
    if (body.bedrooms !== undefined) data.bedrooms = body.bedrooms ?? null;
    if (body.bathrooms !== undefined) data.bathrooms = body.bathrooms ?? null;
    if (body.latitude !== undefined) data.latitude = body.latitude;
    if (body.longitude !== undefined) data.longitude = body.longitude;

    const listing = await this.prisma.listing.update({ where: { id }, data });

    const latitude = listing.latitude === null ? null : Number(listing.latitude);
    const longitude = listing.longitude === null ? null : Number(listing.longitude);
    const latitudeChanged = body.latitude !== undefined && body.latitude !== latitude;
    const longitudeChanged = body.longitude !== undefined && body.longitude !== longitude;
    if ((latitudeChanged || longitudeChanged) && latitude !== null && longitude !== null) {
      await this.setLocation(id, longitude, latitude);
    }

    await this.syncListingSearchDocument(listing);
    return listing;
  }

  /**
   * Public search: Meilisearch resolves the result id set (text relevance +
   * facet filters + sort); PostgreSQL hydrates every hit so status, price and
   * all display fields always come from the database, never the index alone.
   */
  async searchListings(query: SearchListingsQuery): Promise<SearchListingsResult> {
    const limit = query.pageSize;
    const offset = (query.page - 1) * query.pageSize;

    let radiusCandidateIds: string[] | undefined;
    if (query.lat !== undefined && query.lng !== undefined) {
      radiusCandidateIds = await this.findIdsWithinRadius(
        query.lat,
        query.lng,
        query.radiusKm,
      );
    }

    const searchResult = await this.searchService.searchPublicListings({
      q: query.q,
      category: query.category,
      transactionType: query.transactionType,
      propertyType: query.propertyType,
      county: query.county,
      locality: query.subArea,
      furnished: query.furnished,
      condition: query.condition,
      amenities: query.amenities,
      advertiserType: query.advertiserType,
      isVerified: query.isVerified,
      isNewDevelopment: query.isNewDevelopment,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      bedrooms: query.bedrooms,
      bathrooms: query.bathrooms,
      floorAreaMin: query.floorAreaMin,
      floorAreaMax: query.floorAreaMax,
      landSizeMin: query.landSizeMin,
      landSizeMax: query.landSizeMax,
      availableFromBefore: query.availableFrom,
      leaseDurationMonths: query.leaseDurationMonths,
      guestCapacity: query.guestCapacity,
      sort: query.sort,
      limit,
      offset,
      radiusCandidateIds,
    });

    const hitIds = searchResult.hits
      .map((hit) => String(hit.id ?? ''))
      .filter((id) => id.length > 0);

    const rows = hitIds.length
      ? await this.prisma.listing.findMany({
          where: {
            id: { in: hitIds },
            status: 'PUBLISHED',
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
          include: {
            images: {
              where: { type: 'PHOTO' },
              orderBy: { sortOrder: 'asc' },
              take: 1,
            },
          },
        })
      : [];

    // Preserve Meilisearch relevance/sort ordering across the hydrated rows.
    const rowsById = new Map(rows.map((row) => [row.id, row]));
    const hits = hitIds
      .map((id) => rowsById.get(id))
      .filter((row): row is HydratedListingRow => row !== undefined)
      .map(toSearchListingHit);

    const droppedInPage = hitIds.length - rows.length;
    const total = Math.max(
      hits.length,
      searchResult.estimatedTotalHits - Math.max(0, droppedInPage),
    );

    return {
      q: query.q ?? '',
      sort: query.sort ?? 'relevant',
      page: query.page,
      pageSize: query.pageSize,
      total,
      estimatedTotalHits: searchResult.estimatedTotalHits,
      hits,
    };
  }

  @Cron('0 2 * * *')
  async expireListings(): Promise<void> {
    const now = new Date();
    const expiryWhere: Prisma.ListingWhereInput = {
      status: 'PUBLISHED',
      OR: [{ expiredAt: { lt: now } }, { expiresAt: { lt: now } }],
    };
    const expired = await this.prisma.listing.findMany({
      where: expiryWhere,
      select: { id: true },
    });
    if (expired.length === 0) return;
    await this.prisma.listing.updateMany({
      where: expiryWhere,
      data: { status: 'PAUSED' },
    });
    await this.searchService.deleteListingDocuments(expired.map((row) => row.id));
  }

  private async findIdsWithinRadius(
    lat: number,
    lng: number,
    radiusKm: number,
    cap = RADIUS_CANDIDATE_CAP,
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      SELECT id FROM "Listing"
      WHERE status = 'PUBLISHED'
        AND ST_DWithin(
          location,
          ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography,
          ${radiusKm} * 1000
        )
      ORDER BY location <-> ST_SetSRID(ST_MakePoint(${lng}, ${lat}), 4326)::geography
      LIMIT ${cap}`;
    return rows.map((row) => row.id);
  }

  /**
   * Keeps the Meilisearch document in step with the listing lifecycle:
   * published listings are (re)indexed via the mapper; every other status
   * (draft/review/suspended/archived/sold/let/expired) is removed so it can
   * never surface in public search.
   *
   * Lifecycle hooks for task group 5 (SUBMITTED/APPROVED/SUSPENDED/SOLD/LET/
   * EXPIRED admin/advertiser endpoints): call this same helper after each
   * status transition — publish/suspend/reinstate keep the document, the
   * terminal statuses delete it.
   */
  private async syncListingSearchDocument(listing: Listing): Promise<void> {
    if (listing.status === 'PUBLISHED') {
      await this.searchService.indexListingDocument(toListingDocument(listing));
    } else {
      await this.searchService.deleteListingDocument(listing.id);
    }
  }

  private async setLocation(id: string, longitude: number, latitude: number): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE "Listing"
      SET location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
      WHERE id = ${id}`;
  }
}

function toSearchListingHit(row: HydratedListingRow): SearchListingHit {
  const cover = row.images[0];
  const coverUrl = cover?.urlOrPath ?? cover?.storageKey ?? FALLBACK_COVER_IMAGE;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    status: row.status,
    priceAmount: row.priceAmount.toString(),
    currency: row.currency,
    county: row.county,
    locality: row.locality,
    subArea: row.sub_area,
    propertyType: row.propertyType,
    transactionType: row.transactionType,
    furnished: row.furnished,
    condition: row.condition,
    amenities: row.amenities,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    floorAreaValue: row.floorAreaValue === null ? null : row.floorAreaValue.toString(),
    floorAreaUnit: row.floorAreaUnit,
    landSizeValue: row.landSizeValue === null ? null : row.landSizeValue.toString(),
    landSizeUnit: row.landSizeUnit,
    isVerified: row.isVerified,
    isNewDevelopment: row.isNewDevelopment,
    advertiserType: row.orgId ? 'AGENT' : 'OWNER',
    imageUrl: coverUrl,
    publishedAt: row.publishedAt === null ? null : row.publishedAt.toISOString(),
  };
}
