import { ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ListingsService } from './listings.service';
import { scanStream } from '../storage/clamav-client';

jest.mock('../storage/clamav-client', () => ({
  scanStream: jest.fn(),
}));
const scanStreamMock = scanStream as unknown as jest.Mock;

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
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
  },
  listingImage: {
    findMany: jest.fn().mockResolvedValue([]),
    findUnique: jest.fn().mockResolvedValue(null),
    update: jest.fn().mockResolvedValue({}),
    delete: jest.fn().mockResolvedValue({}),
  },
  backupFileRecord: {
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
  subscription: {
    findFirst: jest.fn().mockResolvedValue(null),
  },
  savedSearch: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  savedProperty: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  user: {
    upsert: jest.fn().mockResolvedValue({ id: 'seed-user-1' }),
  },
  userRoleAssignment: {
    findMany: jest.fn().mockResolvedValue([]),
  },
  notification: {
    create: jest.fn().mockResolvedValue({}),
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

const mailMock = {
  send: jest.fn().mockResolvedValue(undefined),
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
  let r2Mock: {
    resolvePublicImageUrl: jest.Mock;
    openObjectStream: jest.Mock;
    deleteFile: jest.Mock;
  };

  /** Streamed object fixture: an async iterable plus a destroy spy. */
  function fakeObjectStream() {
    return {
      stream: (async function* generate() {
        yield Buffer.from('jpeg-bytes');
      })(),
      destroy: jest.fn(),
    };
  }

  beforeEach(() => {
    const notificationsMock = { dispatch: jest.fn().mockResolvedValue(undefined) };
    r2Mock = {
      resolvePublicImageUrl: jest.fn((key: string) =>
        key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/')
          ? key
          : `https://media.kejalens.co.ke/${key}`,
      ),
      openObjectStream: jest.fn(),
      deleteFile: jest.fn(),
    };
    service = new ListingsService(prismaMock as never, searchMock as never, auditMock as never, mailMock as never, notificationsMock as never, r2Mock as never);
    jest.clearAllMocks();
    prismaMock.$executeRaw.mockResolvedValue(1);
    prismaMock.listingImage.findMany.mockResolvedValue([]);
    prismaMock.listingImage.findUnique.mockResolvedValue(null);
    prismaMock.backupFileRecord.deleteMany.mockResolvedValue({ count: 0 });
    prismaMock.userRoleAssignment.findMany.mockResolvedValue([]);
    prismaMock.notification.create.mockResolvedValue({});
    prismaMock.subscription.findFirst.mockResolvedValue(null);
    prismaMock.listing.count.mockResolvedValue(0);
    prismaMock.savedProperty.findMany.mockResolvedValue([]);
  });

  // ─── create ────────────────────────────────────────────────────────────────

  describe('create', () => {
    it('sets advertiserId correctly on the created listing', async () => {
      const listing = fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' });
      prismaMock.listing.create.mockResolvedValue(listing);

      const created = await service.create(
        {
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
        },
        'user-123',
      );

      expect(created.id).toBe('listing-1');
      expect(prismaMock.listing.create).toHaveBeenCalledTimes(1);
      const createData = prismaMock.listing.create.mock.calls[0][0].data;
      expect(createData.advertiserId).toBe('user-123');
    });

    it('throws ForbiddenException when active listing count >= package.listingQuota', async () => {
      prismaMock.subscription.findFirst.mockResolvedValue({
        status: 'ACTIVE',
        package: { listingQuota: 3 },
      });
      prismaMock.listing.count.mockResolvedValue(3);

      await expect(
        service.create(
          {
            title: 'Test Listing',
            description: 'Test description for listing',
            category: 'RENTAL',
            priceAmount: 50000,
            currency: 'KES',
            county: 'Nairobi',
            locality: 'Westlands',
            amenities: [] as string[],
            mediaRefs: [],
          },
          'user-123',
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('skips package limit check when user has no active subscription', async () => {
      prismaMock.subscription.findFirst.mockResolvedValue(null);
      const listing = fakeListing({ advertiserId: 'user-456' });
      prismaMock.listing.create.mockResolvedValue(listing);

      await service.create(
        {
          title: 'Test Listing',
          description: 'Test description for listing',
          category: 'RENTAL',
          priceAmount: 50000,
          currency: 'KES',
          county: 'Nairobi',
          locality: 'Westlands',
          amenities: [] as string[],
          mediaRefs: [],
        },
        'user-456',
      );

      // count should not be called when there is no subscription
      expect(prismaMock.listing.count).not.toHaveBeenCalled();
      expect(prismaMock.listing.create).toHaveBeenCalledTimes(1);
    });
  });

  // ─── submitListing ─────────────────────────────────────────────────────────

  describe('submitListing', () => {
    it('transitions DRAFT → SUBMITTED and returns updated listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SUBMITTED' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.submitListing('listing-1', 'user-123');

      expect(result.status).toBe('SUBMITTED');
      expect(prismaMock.listing.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'SUBMITTED' }) }),
      );
    });

    it('throws ForbiddenException when caller is not the listing owner', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));

      await expect(service.submitListing('listing-1', 'other-user')).rejects.toThrow(ForbiddenException);
    });

    it('throws UnprocessableEntityException when status is PUBLISHED', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED', advertiserId: 'user-123' }));

      await expect(service.submitListing('listing-1', 'user-123')).rejects.toThrow(UnprocessableEntityException);
    });
  });

  // ─── publishListing ────────────────────────────────────────────────────────

  describe('publishListing', () => {
    it('transitions SUBMITTED → PUBLISHED and sets publishedAt', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'PUBLISHED', publishedAt: new Date() });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.publishListing('listing-1', 'admin-1');

      expect(result.status).toBe('PUBLISHED');
      const updateData = prismaMock.listing.update.mock.calls[0][0].data;
      expect(updateData.status).toBe('PUBLISHED');
      expect(updateData.publishedAt).toBeInstanceOf(Date);
    });

    it('throws UnprocessableEntityException when status is DRAFT', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT' }));

      await expect(service.publishListing('listing-1', 'admin-1')).rejects.toThrow(UnprocessableEntityException);
    });
  });

  // ─── rejectListing ─────────────────────────────────────────────────────────

  describe('rejectListing', () => {
    it('transitions SUBMITTED → REJECTED and returns updated listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'REJECTED' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.rejectListing('listing-1', 'Does not meet standards', 'admin-1');

      expect(result.status).toBe('REJECTED');
      expect(prismaMock.listing.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'REJECTED' }) }),
      );
    });

    it('throws UnprocessableEntityException when status is PUBLISHED', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED' }));

      await expect(service.rejectListing('listing-1', 'reason', 'admin-1')).rejects.toThrow(UnprocessableEntityException);
    });
  });

  // ─── suspendListing ────────────────────────────────────────────────────────

  describe('suspendListing', () => {
    it('transitions PUBLISHED → SUSPENDED and calls deleteListingDocument', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SUSPENDED' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.suspendListing('listing-1', 'Policy violation', 'admin-1');

      expect(result.status).toBe('SUSPENDED');
      // syncListingSearchDocument calls deleteListingDocument for non-PUBLISHED
      expect(searchMock.deleteListingDocument).toHaveBeenCalledWith('listing-1');
    });
  });

  // ─── markSold ──────────────────────────────────────────────────────────────

  describe('markSold', () => {
    it('transitions PUBLISHED → SOLD and returns updated listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SOLD' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.markSold('listing-1', 'user-123');

      expect(result.status).toBe('SOLD');
      expect(prismaMock.listing.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'SOLD' }) }),
      );
    });

    it('throws UnprocessableEntityException when status is DRAFT', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));

      await expect(service.markSold('listing-1', 'user-123')).rejects.toThrow(UnprocessableEntityException);
    });
  });

  // ─── archiveListing ────────────────────────────────────────────────────────

  describe('archiveListing', () => {
    it('transitions EXPIRED → ARCHIVED and deletes every image R2 object plus backup records', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'EXPIRED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'ARCHIVED' });
      prismaMock.listing.update.mockResolvedValue(updated);
      prismaMock.listingImage.findMany.mockResolvedValue([
        { storageKey: 'listings/listing-1/a.jpg' },
      ]);

      const result = await service.archiveListing('listing-1', 'user-123');

      expect(result.status).toBe('ARCHIVED');
      expect(prismaMock.listing.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'ARCHIVED' }) }),
      );
      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-1/a.jpg');
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: { in: ['listings/listing-1/a.jpg'] } },
      });
    });

    it('throws UnprocessableEntityException when status is PUBLISHED', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED', advertiserId: 'user-123' }));

      await expect(service.archiveListing('listing-1', 'user-123')).rejects.toThrow(UnprocessableEntityException);
    });
  });

  // ─── update (re-submit on content change) ─────────────────────────────────

  // ─── softDelete ────────────────────────────────────────────────────────────
  describe('softDelete', () => {
    it('archives the listing, removes its search document, and deletes every image R2 object', async () => {
      prismaMock.listing.update.mockResolvedValue(fakeListing({ status: 'ARCHIVED' }));
      prismaMock.listingImage.findMany.mockResolvedValue([
        { storageKey: 'listings/listing-1/a.jpg' },
        { storageKey: 'listings/listing-1/b.jpg' },
      ]);
      r2Mock.deleteFile.mockResolvedValue(undefined);
      const result = await service.softDelete('listing-1');
      expect(result.status).toBe('ARCHIVED');
      expect(searchMock.deleteListingDocument).toHaveBeenCalledWith('listing-1');
      expect(r2Mock.deleteFile).toHaveBeenCalledTimes(2);
      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-1/a.jpg');
      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-1/b.jpg');
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: { in: ['listings/listing-1/a.jpg', 'listings/listing-1/b.jpg'] } },
      });
    });
    it('never throws when an R2 object deletion fails', async () => {
      prismaMock.listing.update.mockResolvedValue(fakeListing({ status: 'ARCHIVED' }));
      prismaMock.listingImage.findMany.mockResolvedValue([
        { storageKey: 'listings/listing-1/a.jpg' },
      ]);
      r2Mock.deleteFile.mockRejectedValue(new Error('R2 unavailable'));
      await expect(service.softDelete('listing-1')).resolves.toMatchObject({
        id: 'listing-1',
        status: 'ARCHIVED',
      });
      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-1/a.jpg');
    });
  });

  // ─── scanListingMedia (ClamAV scanning of confirmed R2 uploads) ────────────
  describe('scanListingMedia', () => {
    const MEDIA_KEY = 'listings/listing-1/1234-photo.jpg';
    const MEDIA_ROW = { scanAttempts: 0 };

    it('streams the object and marks the image row CLEAN when ClamAV reports it clean', async () => {
      const stream = fakeObjectStream();
      prismaMock.listingImage.findUnique.mockResolvedValue(MEDIA_ROW);
      r2Mock.openObjectStream.mockResolvedValue(stream);
      scanStreamMock.mockResolvedValue('CLEAN');
      await service.scanListingMedia('media-1', MEDIA_KEY);
      expect(r2Mock.openObjectStream).toHaveBeenCalledWith(MEDIA_KEY);
      expect(scanStreamMock).toHaveBeenCalledWith(stream.stream);
      // Streaming path only — the object is never buffered whole.
      expect(scanStreamMock).toHaveBeenCalledTimes(1);
      expect(prismaMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { scanStatus: 'CLEAN', scanAttempts: 0 },
      });
      expect(stream.destroy).toHaveBeenCalled();
      expect(r2Mock.deleteFile).not.toHaveBeenCalled();
      expect(prismaMock.listingImage.delete).not.toHaveBeenCalled();
    });
    it('deletes the R2 object and the image row when the object is infected', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue(MEDIA_ROW);
      r2Mock.openObjectStream.mockResolvedValue(fakeObjectStream());
      scanStreamMock.mockResolvedValue('INFECTED');
      await service.scanListingMedia('media-1', MEDIA_KEY);
      expect(r2Mock.deleteFile).toHaveBeenCalledWith(MEDIA_KEY);
      expect(prismaMock.listingImage.delete).toHaveBeenCalledWith({
        where: { id: 'media-1' },
      });
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: MEDIA_KEY },
      });
      expect(auditMock.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LISTING_MEDIA_INFECTED', entityId: 'media-1' }),
      );
    });
    it('flags the image FAILED (attempt-counted) and keeps the confirmed upload when ClamAV is unavailable', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue(MEDIA_ROW);
      r2Mock.openObjectStream.mockResolvedValue(fakeObjectStream());
      scanStreamMock.mockResolvedValue('FAILED');
      await service.scanListingMedia('media-1', MEDIA_KEY);
      expect(prismaMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { scanStatus: 'FAILED', scanAttempts: 1 },
      });
      expect(r2Mock.deleteFile).not.toHaveBeenCalled();
      expect(prismaMock.listingImage.delete).not.toHaveBeenCalled();
    });
    it('purges the object and row once the retry budget is exhausted', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue({ scanAttempts: 4 });
      r2Mock.openObjectStream.mockResolvedValue(fakeObjectStream());
      scanStreamMock.mockResolvedValue('FAILED');
      await service.scanListingMedia('media-1', MEDIA_KEY);
      expect(r2Mock.deleteFile).toHaveBeenCalledWith(MEDIA_KEY);
      expect(prismaMock.listingImage.delete).toHaveBeenCalledWith({
        where: { id: 'media-1' },
      });
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: MEDIA_KEY },
      });
      expect(auditMock.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LISTING_MEDIA_SCAN_ABANDONED', entityId: 'media-1' }),
      );
    });
    it('flags oversize objects SKIPPED_TOO_LARGE and never deletes or rescans them', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue(MEDIA_ROW);
      r2Mock.openObjectStream.mockResolvedValue(fakeObjectStream());
      scanStreamMock.mockResolvedValue('SKIPPED_TOO_LARGE');
      await service.scanListingMedia('media-1', MEDIA_KEY);
      expect(prismaMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { scanStatus: 'SKIPPED_TOO_LARGE', scanAttempts: 1 },
      });
      expect(r2Mock.deleteFile).not.toHaveBeenCalled();
      expect(prismaMock.listingImage.delete).not.toHaveBeenCalled();
      expect(auditMock.log).not.toHaveBeenCalled();
    });
    it('flags the image FAILED when the R2 object cannot be opened for streaming', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue(MEDIA_ROW);
      r2Mock.openObjectStream.mockRejectedValue(new Error('NoSuchKey'));
      await expect(service.scanListingMedia('media-1', MEDIA_KEY)).resolves.toBeUndefined();
      expect(prismaMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { scanStatus: 'FAILED', scanAttempts: 1 },
      });
      expect(scanStreamMock).not.toHaveBeenCalled();
    });
    it('does nothing when the image row was already purged', async () => {
      prismaMock.listingImage.findUnique.mockResolvedValue(null);
      await expect(service.scanListingMedia('media-1', MEDIA_KEY)).resolves.toBeUndefined();
      expect(r2Mock.openObjectStream).not.toHaveBeenCalled();
      expect(scanStreamMock).not.toHaveBeenCalled();
      expect(prismaMock.listingImage.update).not.toHaveBeenCalled();
    });
  });

  // ─── retryPendingMediaScans (periodic PENDING/FAILED sweep) ──────────────
  describe('retryPendingMediaScans', () => {
    const MEDIA_KEY = 'listings/listing-1/1234-photo.jpg';
    it('re-scans PENDING/FAILED media rows on non-archived listings, bounded by attempt count', async () => {
      prismaMock.listingImage.findMany
        .mockResolvedValueOnce([]) // retry-budget-exhausted query
        .mockResolvedValueOnce([{ id: 'media-1', storageKey: MEDIA_KEY }]);
      prismaMock.listingImage.findUnique.mockResolvedValue({ scanAttempts: 0 });
      r2Mock.openObjectStream.mockResolvedValue(fakeObjectStream());
      scanStreamMock.mockResolvedValue('CLEAN');

      await service.retryPendingMediaScans();

      expect(prismaMock.listingImage.findMany).toHaveBeenCalledTimes(2);
      expect(prismaMock.listingImage.findMany.mock.calls[1][0]).toEqual(
        expect.objectContaining({
          where: expect.objectContaining({
            scanStatus: { in: ['PENDING', 'FAILED'] },
            scanAttempts: { lt: 5 },
            listing: { status: { not: 'ARCHIVED' } },
          }),
          orderBy: { createdAt: 'asc' },
          take: 100,
        }),
      );
      expect(r2Mock.openObjectStream).toHaveBeenCalledWith(MEDIA_KEY);
      expect(prismaMock.listingImage.update).toHaveBeenCalledWith({
        where: { id: 'media-1' },
        data: { scanStatus: 'CLEAN', scanAttempts: 0 },
      });
    });
    it('purges retry-exhausted rows instead of rescanning them forever', async () => {
      prismaMock.listingImage.findMany
        .mockResolvedValueOnce([{ id: 'media-1', storageKey: MEDIA_KEY }])
        .mockResolvedValueOnce([]);

      await service.retryPendingMediaScans();

      expect(prismaMock.listingImage.findMany.mock.calls[0][0]).toEqual(
        expect.objectContaining({
          where: expect.objectContaining({
            scanStatus: { in: ['PENDING', 'FAILED'] },
            scanAttempts: { gte: 5 },
          }),
        }),
      );
      expect(r2Mock.deleteFile).toHaveBeenCalledWith(MEDIA_KEY);
      expect(prismaMock.listingImage.delete).toHaveBeenCalledWith({
        where: { id: 'media-1' },
      });
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: MEDIA_KEY },
      });
      expect(auditMock.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'LISTING_MEDIA_SCAN_ABANDONED', entityId: 'media-1' }),
      );
      // Only the exhausted query returned rows; no scan was scheduled.
      expect(scanStreamMock).not.toHaveBeenCalled();
    });
    it('keeps sweeping when an individual retry cannot read the object', async () => {
      prismaMock.listingImage.findMany
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          { id: 'media-1', storageKey: MEDIA_KEY },
          { id: 'media-2', storageKey: 'listings/listing-1/5678-photo.jpg' },
        ]);
      prismaMock.listingImage.findUnique.mockResolvedValue({ scanAttempts: 0 });
      r2Mock.openObjectStream.mockRejectedValue(new Error('NoSuchKey'));

      await expect(service.retryPendingMediaScans()).resolves.toBeUndefined();

      expect(prismaMock.listingImage.update).toHaveBeenCalledTimes(2);
    });
  });

  describe('update', () => {
    it('sets status to SUBMITTED when a content field changes on a PUBLISHED listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED' }));
      const updated = fakeListing({ status: 'SUBMITTED', title: 'Updated title' });
      prismaMock.listing.update.mockResolvedValue(updated);

      await service.update('listing-1', { title: 'Updated title' }, { userId: 'user-123', roles: ['OWNER'] });

      const updateData = prismaMock.listing.update.mock.calls[0][0].data;
      expect(updateData.status).toBe('SUBMITTED');
    });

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
      await expect(
        service.update('missing', { title: 'An updated valid title' }, { userId: 'user-123', roles: ['ADMIN'] }),
      ).rejects.toThrow(NotFoundException);
    });

    // ── DEF-001 ownership authorisation ───────────────────────────────────────

    it('allows the listing owner to update their own listing (regression: DEF-001)', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'DRAFT', title: 'New title updated by owner' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.update(
        'listing-1',
        { title: 'New title updated by owner' },
        { userId: 'user-123', roles: ['OWNER'] },
      );

      expect(result.title).toBe('New title updated by owner');
      expect(prismaMock.listing.update).toHaveBeenCalledTimes(1);
    });

    it('throws ForbiddenException when a different authenticated user tries to update the listing (DEF-001 regression)', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));

      await expect(
        service.update(
          'listing-1',
          { title: 'Malicious update attempt' },
          { userId: 'attacker-999', roles: [] },
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(prismaMock.listing.update).not.toHaveBeenCalled();
    });

    it('allows ADMIN to update a listing they do not own', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SUBMITTED', title: 'Admin corrected title' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.update(
        'listing-1',
        { title: 'Admin corrected title' },
        { userId: 'admin-1', roles: ['ADMIN'] },
      );

      expect(result.title).toBe('Admin corrected title');
      expect(prismaMock.listing.update).toHaveBeenCalledTimes(1);
    });

    it('allows SUPER_ADMIN to update a listing they do not own', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'SUBMITTED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SUBMITTED', title: 'Super admin corrected title' });
      prismaMock.listing.update.mockResolvedValue(updated);

      const result = await service.update(
        'listing-1',
        { title: 'Super admin corrected title' },
        { userId: 'superadmin-1', roles: ['SUPER_ADMIN'] },
      );

      expect(result.title).toBe('Super admin corrected title');
      expect(prismaMock.listing.update).toHaveBeenCalledTimes(1);
    });

    it('throws ForbiddenException when a MODERATOR (non-admin role) tries to update another user\'s listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT', advertiserId: 'user-123' }));

      await expect(
        service.update(
          'listing-1',
          { title: 'Moderator update attempt' },
          { userId: 'mod-1', roles: ['MODERATOR'] },
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(prismaMock.listing.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException (not ForbiddenException) for a missing listing regardless of actor', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(null);

      await expect(
        service.update(
          'nonexistent',
          { title: 'Any title update here' },
          { userId: 'attacker-999', roles: [] },
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('preserves content-change resubmit logic when owner updates a PUBLISHED listing', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'PUBLISHED', advertiserId: 'user-123' }));
      const updated = fakeListing({ status: 'SUBMITTED', title: 'Owner updated title on published listing' });
      prismaMock.listing.update.mockResolvedValue(updated);

      await service.update(
        'listing-1',
        { title: 'Owner updated title on published listing' },
        { userId: 'user-123', roles: ['OWNER'] },
      );

      const updateData = prismaMock.listing.update.mock.calls[0][0].data;
      expect(updateData.status).toBe('SUBMITTED');
    });
  });

  // ─── findAll ───────────────────────────────────────────────────────────────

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

    it('hydrates each row with a resolved cover imageUrl from the photo join', async () => {
      prismaMock.listing.findMany.mockResolvedValue([fakeListing({ status: 'PUBLISHED' })]);
      prismaMock.listingImage.findMany.mockResolvedValue([
        { listingId: 'listing-1', urlOrPath: null, storageKey: 'listings/abc/cover.jpg' },
      ]);

      const rows = await service.findAll({ page: 1, pageSize: 20, radiusKm: 10 });

      expect(prismaMock.listingImage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            listingId: { in: ['listing-1'] },
            type: 'PHOTO',
            scanStatus: 'CLEAN',
          }),
        }),
      );
      expect(rows[0].imageUrl).toBe('https://media.kejalens.co.ke/listings/abc/cover.jpg');
    });

    it('prefers a stored urlOrPath over resolving the storageKey', async () => {
      prismaMock.listing.findMany.mockResolvedValue([fakeListing({ status: 'PUBLISHED' })]);
      prismaMock.listingImage.findMany.mockResolvedValue([
        {
          listingId: 'listing-1',
          urlOrPath: 'https://media.kejalens.co.ke/listings/abc/stored.jpg',
          storageKey: 'listings/abc/stored.jpg',
        },
      ]);

      const rows = await service.findAll({ page: 1, pageSize: 20, radiusKm: 10 });

      expect(rows[0].imageUrl).toBe('https://media.kejalens.co.ke/listings/abc/stored.jpg');
      expect(r2Mock.resolvePublicImageUrl).toHaveBeenCalledWith(
        'https://media.kejalens.co.ke/listings/abc/stored.jpg',
        '/images/properties/modern-house.jpg',
      );
    });

    it('falls back to the placeholder cover when a listing has no photo', async () => {
      prismaMock.listing.findMany.mockResolvedValue([fakeListing({ status: 'PUBLISHED' })]);
      prismaMock.listingImage.findMany.mockResolvedValue([]);

      const rows = await service.findAll({ page: 1, pageSize: 20, radiusKm: 10 });

      expect(rows[0].imageUrl).toBe('/images/properties/modern-house.jpg');
    });

    it('hydrates covers on the PostGIS proximity path too', async () => {
      prismaMock.$queryRaw.mockResolvedValue([fakeListing({ id: 'listing-raw', status: 'PUBLISHED' })]);
      prismaMock.listingImage.findMany.mockResolvedValue([
        { listingId: 'listing-raw', urlOrPath: null, storageKey: 'listings/raw/cover.jpg' },
      ]);

      const rows = await service.findAll({
        page: 1,
        pageSize: 20,
        radiusKm: 10,
        lat: -1.26,
        lng: 36.8,
      });

      expect(rows[0].imageUrl).toBe('https://media.kejalens.co.ke/listings/raw/cover.jpg');
    });
  });

  // ─── findOneBySlug ─────────────────────────────────────────────────────────

  describe('findOneBySlug', () => {
    const fakeImage = (overrides: Record<string, unknown> = {}) => ({
      id: 'image-1',
      listingId: 'listing-1',
      type: 'PHOTO',
      storageKey: 'listings/abc/1.jpg',
      urlOrPath: null,
      mimeType: 'image/jpeg',
      sizeBytes: 1024,
      width: null,
      height: null,
      sortOrder: 0,
      altText: null,
      createdAt: new Date(),
      ...overrides,
    });

    it('resolves a full URL for images whose urlOrPath is null', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(
        fakeListing({
          status: 'PUBLISHED',
          images: [fakeImage({ urlOrPath: null, storageKey: 'listings/abc/1.jpg' })],
        }),
      );

      const listing = await service.findOneBySlug('kileleshwa-2-bedroom-rental');

      // The gallery join only loads ClamAV-CLEAN media.
      expect(prismaMock.listing.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            images: expect.objectContaining({ where: { scanStatus: 'CLEAN' } }),
          }),
        }),
      );
      expect(listing.images[0].urlOrPath).toBe(
        'https://media.kejalens.co.ke/listings/abc/1.jpg',
      );
      expect(r2Mock.resolvePublicImageUrl).toHaveBeenCalledWith(
        'listings/abc/1.jpg',
        '/images/properties/modern-house.jpg',
      );
    });

    it('keeps an already-stored urlOrPath untouched', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(
        fakeListing({
          status: 'PUBLISHED',
          images: [
            fakeImage({
              urlOrPath: 'https://media.kejalens.co.ke/listings/abc/stored.jpg',
            }),
          ],
        }),
      );

      const listing = await service.findOneBySlug('kileleshwa-2-bedroom-rental');

      expect(listing.images[0].urlOrPath).toBe(
        'https://media.kejalens.co.ke/listings/abc/stored.jpg',
      );
      expect(r2Mock.resolvePublicImageUrl).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the slug is unknown', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(null);
      await expect(service.findOneBySlug('missing-slug')).rejects.toThrow(NotFoundException);
    });

    it('throws NotFoundException when the listing is not PUBLISHED', async () => {
      prismaMock.listing.findUnique.mockResolvedValue(fakeListing({ status: 'DRAFT' }));
      await expect(service.findOneBySlug('kileleshwa-2-bedroom-rental')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ─── findOneById ───────────────────────────────────────────────────────────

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

  // ─── search ────────────────────────────────────────────────────────────────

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
      // Hydration joins only ClamAV-CLEAN photo rows for the public cover URL.
      expect(prismaMock.listing.findMany.mock.calls[0][0].include.images.where).toEqual({
        type: 'PHOTO',
        scanStatus: 'CLEAN',
      });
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
