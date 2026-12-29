import { AccountsService } from './accounts.service';

// Minimal stubs — only what AccountsService actually calls.
const prismaMock = {
  savedProperty: {
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
  },
  user: {
    findUniqueOrThrow: jest.fn(),
    update: jest.fn().mockResolvedValue({}),
  },
  session: {
    updateMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
  listing: {
    findMany: jest.fn().mockResolvedValue([]),
    update: jest.fn().mockResolvedValue({}),
  },
  backupFileRecord: {
    deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
};

const auditMock = { log: jest.fn().mockResolvedValue(undefined) };
const searchMock = { deleteListingDocument: jest.fn().mockResolvedValue(undefined) };

function fakeSavedItem(overrides: Record<string, unknown> = {}) {
  return {
    id: 'saved-1',
    userId: 'user-123',
    listingId: 'listing-1',
    createdAt: new Date(),
    listing: {
      id: 'listing-1',
      slug: 'kileleshwa-2-bedroom-rental',
      title: 'Bright 2-bedroom apartment in Kileleshwa',
      county: 'Nairobi',
      priceAmount: '65000.00',
      currency: 'KES',
      images: [],
    },
    ...overrides,
  };
}

describe('AccountsService', () => {
  let service: AccountsService;
  let r2Mock: { resolvePublicImageUrl: jest.Mock; deleteFile: jest.Mock };

  beforeEach(() => {
    r2Mock = {
      resolvePublicImageUrl: jest.fn((key: string) =>
        key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/')
          ? key
          : `https://media.kejalens.co.ke/${key}`,
      ),
      deleteFile: jest.fn().mockResolvedValue(undefined),
    };
    service = new AccountsService(
      prismaMock as never,
      auditMock as never,
      searchMock as never,
      r2Mock as never,
    );
    jest.clearAllMocks();
    prismaMock.savedProperty.findMany.mockResolvedValue([]);
    prismaMock.savedProperty.count.mockResolvedValue(0);
    prismaMock.user.update.mockResolvedValue({});
    prismaMock.session.updateMany.mockResolvedValue({ count: 0 });
    prismaMock.listing.findMany.mockResolvedValue([]);
    prismaMock.listing.update.mockResolvedValue({});
    prismaMock.backupFileRecord.deleteMany.mockResolvedValue({ count: 0 });
  });

  // ─── getSavedProperties ───────────────────────────────────────────────────

  describe('getSavedProperties', () => {
    it('resolves a coverUrl from the joined image storageKey when urlOrPath is null', async () => {
      prismaMock.savedProperty.findMany.mockResolvedValue([
        fakeSavedItem({
          listing: {
            ...fakeSavedItem().listing,
            images: [{ urlOrPath: null, storageKey: 'listings/abc/cover.jpg' }],
          },
        }),
      ]);
      prismaMock.savedProperty.count.mockResolvedValue(1);

      const result = await service.getSavedProperties('user-123', 1, 20);

      expect(result.items[0].listing.coverUrl).toBe(
        'https://media.kejalens.co.ke/listings/abc/cover.jpg',
      );
      expect(r2Mock.resolvePublicImageUrl).toHaveBeenCalledWith(
        'listings/abc/cover.jpg',
        '/images/properties/modern-house.jpg',
      );
      expect(result.total).toBe(1);
    });

    it('prefers a stored urlOrPath over resolving the storageKey', async () => {
      prismaMock.savedProperty.findMany.mockResolvedValue([
        fakeSavedItem({
          listing: {
            ...fakeSavedItem().listing,
            images: [
              {
                urlOrPath: 'https://media.kejalens.co.ke/listings/abc/stored.jpg',
                storageKey: 'listings/abc/stored.jpg',
              },
            ],
          },
        }),
      ]);

      const result = await service.getSavedProperties('user-123', 1, 20);

      expect(result.items[0].listing.coverUrl).toBe(
        'https://media.kejalens.co.ke/listings/abc/stored.jpg',
      );
    });

    it('falls back to the placeholder cover when the listing has no images', async () => {
      prismaMock.savedProperty.findMany.mockResolvedValue([fakeSavedItem()]);

      const result = await service.getSavedProperties('user-123', 1, 20);

      expect(result.items[0].listing.coverUrl).toBe('/images/properties/modern-house.jpg');
      expect(r2Mock.resolvePublicImageUrl).not.toHaveBeenCalled();
    });

    it('queries saved properties scoped to the user with pagination', async () => {
      await service.getSavedProperties('user-123', 2, 10);

      expect(prismaMock.savedProperty.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123' },
          skip: 10,
          take: 10,
        }),
      );
      expect(prismaMock.savedProperty.count).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
    });

    it('joins only ClamAV-CLEAN images for the saved-property cover', async () => {
      await service.getSavedProperties('user-123', 1, 20);

      const findArgs = prismaMock.savedProperty.findMany.mock.calls[0][0];
      expect(findArgs.include.listing.include.images.where).toEqual({ scanStatus: 'CLEAN' });
    });
  });

  // ─── deleteAccount ─────────────────────────────────────────────────────────

  describe('deleteAccount', () => {
    it('removes archived listing media objects and invalidates their backup records', async () => {
      prismaMock.listing.findMany.mockResolvedValue([
        {
          id: 'listing-1',
          advertiserId: 'user-123',
          status: 'PUBLISHED',
          images: [{ storageKey: 'listings/listing-1/a.jpg' }],
        },
      ]);

      await expect(service.deleteAccount('user-123')).resolves.toBeUndefined();

      expect(prismaMock.listing.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'listing-1' },
          data: expect.objectContaining({ status: 'ARCHIVED' }),
        }),
      );
      expect(searchMock.deleteListingDocument).toHaveBeenCalledWith('listing-1');
      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-1/a.jpg');
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: { in: ['listings/listing-1/a.jpg'] } },
      });
    });

    it('never fails account deletion when R2 object deletion errors', async () => {
      prismaMock.listing.findMany.mockResolvedValue([
        {
          id: 'listing-2',
          advertiserId: 'user-123',
          status: 'SUBMITTED',
          images: [{ storageKey: 'listings/listing-2/b.jpg' }],
        },
      ]);
      r2Mock.deleteFile.mockRejectedValue(new Error('R2 unavailable'));

      await expect(service.deleteAccount('user-123')).resolves.toBeUndefined();

      expect(r2Mock.deleteFile).toHaveBeenCalledWith('listings/listing-2/b.jpg');
      expect(prismaMock.backupFileRecord.deleteMany).toHaveBeenCalledWith({
        where: { storageKey: { in: ['listings/listing-2/b.jpg'] } },
      });
    });
  });
});
