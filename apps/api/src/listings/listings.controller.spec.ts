import { BadRequestException } from '@nestjs/common';
import { ListingsController } from './listings.controller';

// Minimal stubs — only what ListingsController actually calls.
const listingsServiceMock = {
  findAll: jest.fn(),
  findOneById: jest.fn(),
  findOneBySlug: jest.fn(),
  findPublishedById: jest.fn(),
  createEnquiry: jest.fn(),
  softDelete: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  searchListings: jest.fn(),
  scanListingMedia: jest.fn().mockResolvedValue(undefined),
};

const subscriptionsServiceMock = {
  resolveEntitlements: jest.fn(),
  findUpgradePackage: jest.fn(),
};

const r2ServiceMock = {
  getPresignedPutUrl: jest.fn(),
  objectExists: jest.fn(),
  resolvePublicImageUrl: jest.fn(),
};

const prismaServiceMock = {
  listing: { findUnique: jest.fn() },
  listingImage: { create: jest.fn(), update: jest.fn() },
};

describe('ListingsController', () => {
  let controller: ListingsController;

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ?? 'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
    process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:7700';
    process.env.MEILISEARCH_MASTER_KEY =
      process.env.MEILISEARCH_MASTER_KEY ?? 'change_this_local_dev_key';
  });

  beforeEach(() => {
    controller = new ListingsController(
      listingsServiceMock as never,
      subscriptionsServiceMock as never,
      r2ServiceMock as never,
      prismaServiceMock as never,
    );
    jest.clearAllMocks();
  });

  describe('GET /listings', () => {
    it('returns the service findAll result for a valid query', async () => {
      const rows = [{ id: 'listing-1', title: 'Bright 2-bedroom apartment in Kileleshwa' }];
      listingsServiceMock.findAll.mockResolvedValue(rows);
      const result = await controller.list({ page: '1', pageSize: '20', radiusKm: '10' });
      expect(listingsServiceMock.findAll).toHaveBeenCalledWith({
        page: 1,
        pageSize: 20,
        radiusKm: 10,
        category: undefined,
        county: undefined,
        bedrooms: undefined,
        lat: undefined,
        lng: undefined,
      });
      expect(result).toEqual(rows);
    });

    it('rejects lat without lng with BadRequestException', async () => {
      await expect(controller.list({ page: '1', lat: '-1.26' })).rejects.toThrow(
        BadRequestException,
      );
      expect(listingsServiceMock.findAll).not.toHaveBeenCalled();
    });
  });

  describe('GET /listings/search', () => {
    it('delegates a trimmed q with parsed pagination to the service', async () => {
      const payload = { query: 'Kileleshwa', total: 1, hits: [{ id: 'listing-1' }] };
      listingsServiceMock.searchListings.mockResolvedValue(payload);
      const result = await controller.search({
        q: ' Kileleshwa ',
        page: '2',
        pageSize: '5',
        sort: 'price_asc',
      });
      expect(listingsServiceMock.searchListings).toHaveBeenCalledWith({
        q: 'Kileleshwa',
        page: 2,
        pageSize: 5,
        sort: 'price_asc',
        radiusKm: 10,
      });
      expect(result).toEqual(payload);
    });
    it('allows search without a q parameter', async () => {
      const payload = { total: 5, hits: [] };
      listingsServiceMock.searchListings.mockResolvedValue(payload);
      const result = await controller.search({ page: '1', sort: 'recent' });
      expect(listingsServiceMock.searchListings).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, sort: 'recent' }),
      );
      expect(result).toEqual(payload);
    });
    it('rejects lat without lng with BadRequestException', async () => {
      await expect(controller.search({ q: 'Kileleshwa', lat: '-1.26' })).rejects.toThrow(
        BadRequestException,
      );
      expect(listingsServiceMock.searchListings).not.toHaveBeenCalled();
    });
  });

  describe('GET /listings/:id', () => {
    it('returns the listing found by the service', async () => {
      const listing = { id: 'listing-1', slug: 'kileleshwa-2-bedroom-rental' };
      listingsServiceMock.findOneById.mockResolvedValue(listing);
      const result = await controller.findOne('listing-1');
      expect(listingsServiceMock.findOneById).toHaveBeenCalledWith('listing-1');
      expect(result).toEqual(listing);
    });
  });

  describe('POST /listings', () => {
    it('creates and returns the listing for a valid body', async () => {
      const created = { id: 'listing-2', slug: 'runda-townhouse-x1' };
      listingsServiceMock.create.mockResolvedValue(created);
      const fakeReq = { user: { userId: 'user-123', roles: ['OWNER'] } } as never;
      const result = await controller.create({
        title: 'Four bedroom townhouse in Runda',
        description: 'Spacious townhouse on a quiet cul-de-sac with a mature garden.',
        category: 'DEVELOPMENT',
        priceAmount: 32500000,
        county: 'Nairobi',
        latitude: -1.2126,
        longitude: 36.8197,
      }, fakeReq);
      expect(listingsServiceMock.create).toHaveBeenCalledTimes(1);
      expect(listingsServiceMock.create).toHaveBeenCalledWith(expect.objectContaining({ title: 'Four bedroom townhouse in Runda' }), 'user-123');
      expect(result).toEqual(created);
    });

    it('rejects an invalid body with BadRequestException', async () => {
      const fakeReq = { user: { userId: 'user-123', roles: ['OWNER'] } } as never;
      await expect(controller.create({ title: 'too short' }, fakeReq)).rejects.toThrow(BadRequestException);
      expect(listingsServiceMock.create).not.toHaveBeenCalled();
    });
  });

  describe('PATCH /listings/:id', () => {
    it('updates and returns the listing for a valid body, passing the actor to the service', async () => {
      const updated = { id: 'listing-1', status: 'PUBLISHED' };
      listingsServiceMock.update.mockResolvedValue(updated);
      const fakeReq = { user: { userId: 'admin-1', roles: ['ADMIN'] } } as any;
      const result = await controller.update('listing-1', { status: 'PUBLISHED' }, fakeReq);
      expect(listingsServiceMock.update).toHaveBeenCalledWith(
        'listing-1',
        { status: 'PUBLISHED' },
        { userId: 'admin-1', roles: ['ADMIN'] },
      );
      expect(result).toEqual(updated);
    });

    it('passes the owner actor to the service when called by the listing owner', async () => {
      const updated = { id: 'listing-1', title: 'Updated title' };
      listingsServiceMock.update.mockResolvedValue(updated);
      const fakeReq = { user: { userId: 'owner-1', roles: ['OWNER'] } } as any;
      await controller.update('listing-1', { title: 'Updated title' }, fakeReq);
      expect(listingsServiceMock.update).toHaveBeenCalledWith(
        'listing-1',
        { title: 'Updated title' },
        { userId: 'owner-1', roles: ['OWNER'] },
      );
    });

    it('rejects an invalid body with BadRequestException', async () => {
      const fakeReq = { user: { userId: 'admin-1', roles: ['ADMIN'] } } as any;
      // title must be at least 10 characters per the schema
      await expect(
        controller.update('listing-1', { title: 'abc' }, fakeReq),
      ).rejects.toThrow(BadRequestException);
      expect(listingsServiceMock.update).not.toHaveBeenCalled();
    });
  });

  describe('POST /listings/media/confirm', () => {
    const fakeReq = { user: { userId: 'user-123', roles: ['OWNER'] } } as never;
    const validBody = {
      listingId: 'listing-1',
      storageKey: 'listings/listing-1/1234-photo.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 204800,
    };
    const createdMedia = {
      id: 'media-1',
      listingId: 'listing-1',
      storageKey: 'listings/listing-1/1234-photo.jpg',
      urlOrPath: null,
      mimeType: 'image/jpeg',
      sizeBytes: 204800,
      type: 'PHOTO',
      sortOrder: 0,
      width: null,
      height: null,
    };

    it('resolves URL, persists urlOrPath, and returns full URL in response', async () => {
      prismaServiceMock.listing.findUnique.mockResolvedValue({
        id: 'listing-1',
        advertiserId: 'user-123',
      });
      r2ServiceMock.objectExists.mockResolvedValue(true);
      prismaServiceMock.listingImage.create.mockResolvedValue(createdMedia);
      const resolvedUrl = 'https://pub.r2.example.com/listings/listing-1/1234-photo.jpg';
      r2ServiceMock.resolvePublicImageUrl.mockReturnValue(resolvedUrl);
      prismaServiceMock.listingImage.update.mockResolvedValue({
        ...createdMedia,
        urlOrPath: resolvedUrl,
      });

      const result = await controller.confirmMedia(validBody, fakeReq);

      expect(r2ServiceMock.resolvePublicImageUrl).toHaveBeenCalledWith(validBody.storageKey);
      expect(prismaServiceMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { urlOrPath: resolvedUrl },
      });
      expect(result).toMatchObject({ id: 'media-1', urlOrPath: resolvedUrl });
    });

    it('swallows missing R2_PUBLIC_BASE_URL and does NOT update the DB record', async () => {
      prismaServiceMock.listing.findUnique.mockResolvedValue({
        id: 'listing-1',
        advertiserId: 'user-123',
      });
      r2ServiceMock.objectExists.mockResolvedValue(true);
      prismaServiceMock.listingImage.create.mockResolvedValue(createdMedia);
      r2ServiceMock.resolvePublicImageUrl.mockImplementation(() => {
        throw new Error('R2_PUBLIC_BASE_URL is not configured.');
      });

      const result = await controller.confirmMedia(validBody, fakeReq);

      expect(prismaServiceMock.listingImage.update).not.toHaveBeenCalled();
      expect(result).toMatchObject({ id: 'media-1', urlOrPath: null });
    });

    it('persists the media row as scanStatus PENDING and schedules the ClamAV scan', async () => {
      prismaServiceMock.listing.findUnique.mockResolvedValue({
        id: 'listing-1',
        advertiserId: 'user-123',
      });
      r2ServiceMock.objectExists.mockResolvedValue(true);
      prismaServiceMock.listingImage.create.mockResolvedValue(createdMedia);
      r2ServiceMock.resolvePublicImageUrl.mockReturnValue(
        'https://pub.r2.example.com/listings/listing-1/1234-photo.jpg',
      );
      await controller.confirmMedia(validBody, fakeReq);
      expect(prismaServiceMock.listingImage.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            storageKey: validBody.storageKey,
            scanStatus: 'PENDING',
          }),
        }),
      );
      expect(listingsServiceMock.scanListingMedia).toHaveBeenCalledWith(
        'media-1',
        validBody.storageKey,
      );
    });
    it('still confirms the upload when the ClamAV scan fails', async () => {
      prismaServiceMock.listing.findUnique.mockResolvedValue({
        id: 'listing-1',
        advertiserId: 'user-123',
      });
      r2ServiceMock.objectExists.mockResolvedValue(true);
      prismaServiceMock.listingImage.create.mockResolvedValue(createdMedia);
      r2ServiceMock.resolvePublicImageUrl.mockImplementation(() => {
        throw new Error('R2_PUBLIC_BASE_URL is not configured.');
      });
      listingsServiceMock.scanListingMedia.mockRejectedValue(new Error('clamav unreachable'));
      const result = await controller.confirmMedia(validBody, fakeReq);
      expect(result).toMatchObject({ id: 'media-1', urlOrPath: null });
      expect(listingsServiceMock.scanListingMedia).toHaveBeenCalledWith(
        'media-1',
        validBody.storageKey,
      );
    });
    it('returns urlOrPath: null in response shape when base URL is missing', async () => {
      prismaServiceMock.listing.findUnique.mockResolvedValue({
        id: 'listing-1',
        advertiserId: 'user-123',
      });
      r2ServiceMock.objectExists.mockResolvedValue(true);
      prismaServiceMock.listingImage.create.mockResolvedValue(createdMedia);
      r2ServiceMock.resolvePublicImageUrl.mockImplementation(() => {
        throw new Error('R2_PUBLIC_BASE_URL is not configured.');
      });

      const result = await controller.confirmMedia(validBody, fakeReq);

      expect(result).toEqual(expect.objectContaining({
        storageKey: validBody.storageKey,
        urlOrPath: null,
      }));
    });
  });
});
