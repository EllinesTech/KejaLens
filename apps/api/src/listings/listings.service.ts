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

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 8);
  return `${base || 'listing'}-${suffix}`;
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
    return this.prisma.listing.update({
      where: { id },
      data: { status: 'ARCHIVED' },
    });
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
    await this.searchService.indexListingDocument(toListingDocument(listing));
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

    await this.searchService.indexListingDocument(toListingDocument(listing));
    return listing;
  }

  async searchListings(query: SearchListingsQuery): Promise<{
    query: string;
    total: number;
    hits: Record<string, unknown>[];
  }> {
    const hits = await this.searchService.searchListings(query.q, {
      limit: query.limit,
      offset: query.offset,
    });
    return { query: query.q, total: hits.length, hits };
  }

  @Cron('0 2 * * *')
  async expireListings(): Promise<void> {
    const now = new Date();
    await this.prisma.listing.updateMany({
      where: {
        status: 'PUBLISHED',
        expiredAt: { lt: now },
      },
      data: { status: 'PAUSED' },
    });
  }

  private async setLocation(id: string, longitude: number, latitude: number): Promise<void> {
    await this.prisma.$executeRaw`
      UPDATE "Listing"
      SET location = ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography
      WHERE id = ${id}`;
  }
}
