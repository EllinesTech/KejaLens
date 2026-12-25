import { NotFoundException } from '@nestjs/common';
import { ListingsService } from './listings.service';
// Minimal structural Decimal stub — keeps the spec free of a generated-client dependency.
function decimal(value: string) {
  return {
    toString: () => value,
    toFixed: (dp: number) => Number(value).toFixed(dp),
  };
}

// Minimal stubs — only what ListingsService actually calls.
const prismaMock = {
  listing: {
    create: jest.fn(),
    update: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
  },
  subscription: {
    findFirst: jest.fn().mockResolvedValue(null),
  },
  user: {
    upsert: jest.fn().mockResolvedValue({ id: 'seed-user-1' }),
  },
  $queryRaw: jest.fn(),
  $executeRaw: jest.fn().mockResolvedValue(1),
};

const searchMock = {
  ensureListingIndex: jest.fn().mockResolvedValue(undefined),
  indexListingDocument: jest.fn().mockResolvedValue(undefined),
  deleteListingDocument: jest.fn().mockResolvedValue(undefined),
  deleteListingDocuments: jest.fn().mockResolvedValue(undefined),
  searchPublicListings: jest.fn(),
};

const auditMock = {
  log: jest.fn().mockResolvedValue(undefined),
};

function fakeListing(overrides: Record<string, unknown> = {}) {
  return {
    id: 'listing-1',
    slug: 'kileleshwa-2-bedroom-rental',
    title: 'Bright 2-bedroom apartment in Kileleshwa',
    description: 'A modern two bedroom apartment with ample parking and 24/7 security.',
    category: 'RENTAL',
    status: 'SUBMITTED',
    priceAmount: decimal('65000.00'),
    currency: 'KES',
    county: 'Nairobi',
    locality: 'Kileleshwa',
    addressLabel: null,
    bedrooms: 2,
    bathrooms: 1,
    landSizeValue: null,
    landSizeUnit: null,
    advertiserId: 'user-123',
    publishedAt: null,
    sub_area: null,
    propertyType: null,
    transactionType: null,
    furnished: null,
    condition: null,
    amenities: [],
    floorAreaValue: null,
    floorAreaUnit: null,
    isVerified: false,
    isNewDevelopment: false,
    isOffPlan: false,
    orgId: null,
    images: [],
    latitude: decimal('-1.2756'),
    longitude: decimal('36.7824'),
    ...overrides,
  };
}

describe('ListingsService', () => {
  let service: ListingsService;

  beforeEach(() => {
    service = new ListingsService(prismaMock as never, searchMock as never, auditMock as never);
    jest.clearAllMocks();
    prismaMock.$executeRaw.mockResolvedValue(1);
  });

  describe('create', () => {
    it('inserts the row with status SUBMITTED, isVerified false, and correct advertiserId', async () => {
      const listing = fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' });
      prismaMock.listing.create.mockResolvedValue(listing);

      const created = await service.create({
        title: 'Bright 2-bedroom apartment in Kileleshwa',
        description: 'A modern two bedroom apartment with ample parking and 24/7 security.',
        category: 'RENTAL',
        priceAmount: 65000,
        currency: 'KES',
        county: 'Nairobi',
        locality: 'Kileleshwa',
        bedrooms: 2,
        bathrooms: 1,
        amenities: [] as string[],
        mediaRefs: [],
        latitude: -1.2756,
        longitude: 36.7824,
      }, 'user-123');

      expect(created.id).toBe('listing-1');
      expect(prismaMock.user.upsert).not.toHaveBeenCalled();
      expect(prismaMock.listing.create).toHaveBeenCalledTimes(1);
      const createData = prismaMock.listing.create.mock.calls[0][0].data;
      expect(createData.advertiserId).toBe('user-123');
      expect(createData.status).toBe('SUBMITTED');
      expect(createData.isVerified).toBe(false);
      expect(prismaMock.$executeRaw).toHaveBeenCalledTimes(1);
      expect(String(prismaMock.$executeRaw.mock.calls[0][0][0])).toContain('UPDATE "Listing"');
      // SUBMITTED listings are not yet public — no index update needed.
      expect(searchMock.indexListingDocument).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('uses findMany with a PUBLISHED filter when lat/lng are absent', async () => {
      prismaMock.listing.findMany.mockResolvedValue([]);

      await service.findAll({ page: 1, pageSize: 20, radiusKm: 10 });

      expect(prismaMock.listing.findMany).toHaveBeenCalledTimes(1);
      expect(prismaMock.listing.findMany.mock.calls[0][0].where).toMatchObject({
        status: 'PUBLISHED',
      });
      expect(prismaMock.$queryRaw).not.toHaveBeenCalled();
    });

    it('uses $queryRaw PostGIS proximity SQL when lat+lng are present', async () => {
      prismaMock.$queryRaw.mockResolvedValue([]);

      await service.findAll({ page: 1, pageSize: 20, radiusKm: 10, lat: -1.26, lng: 36.8 });

      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
      expect(String(prismaMock.$queryRaw.mock.calls[0][0][0])).toContain('ST_DWithin');
      expect(prismaMock.listing.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOneById', () => {
    it('returns the listing when present', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing());
      const listing = await service.findOneById('listing-1');
      expect(listing.id).toBe('listing-1');
    });

    it('throws NotFoundException when the id is unknown', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(null);
      await expect(service.findOneById('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('sets publishedAt on transition to PUBLISHED and re-indexes the document', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT' }));
      const updated = fakeListing({ status: 'PUBLISHED', publishedAt: new Date() });
      prismaMock.listing.update.mockResolvedValue(updated);

      await service.update('listing-1', { status: 'PUBLISHED' }, { userId: 'user-123', roles: ['ADMIN'] });

      expect(prismaMock.listing.update).toHaveBeenCalledTimes(1);
      const updateArgs = prismaMock.listing.update.mock.calls[0][0];
      expect(updateArgs.where).toEqual({ id: 'listing-1' });
      expect(updateArgs.data.publishedAt).toBeInstanceOf(Date);
      expect(searchMock.indexListingDocument).toHaveBeenCalledTimes(1);
      expect((searchMock.indexListingDocument as jest.Mock).mock.calls[0][0]).toMatchObject({
        id: 'listing-1',
        status: 'PUBLISHED',
      });
    });

    it('throws NotFoundException for an unknown id', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(null);
      await expect(service.update('missing', { title: 'An updated valid title' }, { userId: 'user-123', roles: ['ADMIN'] })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('search', () => {
    it('delegates to searchService.searchPublicListings and hydrates DB rows', async () => {
      searchMock.searchPublicListings.mockResolvedValue({
        hits: [{ id: 'listing-1' }],
        estimatedTotalHits: 1,
      });
      prismaMock.listing.findMany.mockResolvedValue([
        fakeListing({ status: 'PUBLISHED', images: [] }),
      ]);

      const result = await service.searchListings({
        q: 'Kileleshwa',
        page: 1,
        pageSize: 20,
        sort: 'relevant',
        radiusKm: 10,
      });

      expect(searchMock.searchPublicListings).toHaveBeenCalledTimes(1);
      expect(searchMock.searchPublicListings.mock.calls[0][0]).toMatchObject({
        q: 'Kileleshwa',
        limit: 20,
        offset: 0,
      });
      expect(prismaMock.listing.findMany).toHaveBeenCalledTimes(1);
      expect(result.total).toBe(1);
      expect(result.hits).toHaveLength(1);
      expect(result.hits[0].id).toBe('listing-1');
    });

    it('always queries PostgreSQL hydration with status=PUBLISHED filter', async () => {
      searchMock.searchPublicListings.mockResolvedValue({
        hits: [{ id: 'listing-draft' }],
        estimatedTotalHits: 1,
      });
      // DB returns 0 rows because the listing is not PUBLISHED
      prismaMock.listing.findMany.mockResolvedValue([]);

      const result = await service.searchListings({
        page: 1,
        pageSize: 20,
        sort: 'relevant',
        radiusKm: 10,
      });

      expect(prismaMock.listing.findMany).toHaveBeenCalledTimes(1);
      const whereArg = prismaMock.listing.findMany.mock.calls[0][0].where;
      // Hydration always constrains to PUBLISHED status
      expect(whereArg).toMatchObject({ status: 'PUBLISHED' });
      // Non-PUBLISHED hit is dropped from results
      expect(result.hits).toHaveLength(0);
    });
  });
});
