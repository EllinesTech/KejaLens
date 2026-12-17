import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { InternalTokenGuard } from './internal-token.guard';

// Minimal stubs — only what ListingsController actually calls.
const listingsServiceMock = {
  findAll: jest.fn(),
  findOneById: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  searchListings: jest.fn(),
};

function makeContext(headers: Record<string, string | undefined>) {
  return {
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  } as never;
}

describe('ListingsController', () => {
  let controller: ListingsController;
  let guard: InternalTokenGuard;

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ?? 'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
    process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:7700';
    process.env.MEILISEARCH_MASTER_KEY = process.env.MEILISEARCH_MASTER_KEY ?? 'change_this_local_dev_key';
    process.env.INTERNAL_API_TOKEN ??= 'kejalens_local_dev_internal';
  });

  beforeEach(() => {
    controller = new ListingsController(listingsServiceMock as never);
    guard = new InternalTokenGuard();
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
      await expect(controller.list({ page: '1', lat: '-1.26' })).rejects.toThrow(BadRequestException);
      expect(listingsServiceMock.findAll).not.toHaveBeenCalled();
    });
  });

  describe('GET /listings/search', () => {
    it('delegates a trimmed non-empty q to the service', async () => {
      const payload = { query: 'Kileleshwa', total: 1, hits: [{ id: 'listing-1' }] };
      listingsServiceMock.searchListings.mockResolvedValue(payload);

      const result = await controller.search({ q: ' Kileleshwa ', limit: '20', offset: '0' });

      expect(listingsServiceMock.searchListings).toHaveBeenCalledWith({ q: 'Kileleshwa', limit: 20, offset: 0 });
      expect(result).toEqual(payload);
    });

    it('rejects an empty q with BadRequestException', async () => {
      await expect(controller.search({ q: '   ' })).rejects.toThrow(BadRequestException);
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

  describe('POST /listings (InternalTokenGuard)', () => {
    it('creates and returns the listing for a valid guarded body', async () => {
      const created = { id: 'listing-2', slug: 'runda-townhouse-x1' };
      listingsServiceMock.create.mockResolvedValue(created);

      const result = await controller.create({
        title: 'Four bedroom townhouse in Runda',
        description: 'Spacious townhouse on a quiet cul-de-sac with a mature garden.',
        category: 'DEVELOPMENT',
        priceAmount: 32500000,
        county: 'Nairobi',
        latitude: -1.2126,
        longitude: 36.8197,
      });

      expect(listingsServiceMock.create).toHaveBeenCalledTimes(1);
      expect(result).toEqual(created);
    });

    it('rejects an invalid body with BadRequestException', async () => {
      await expect(controller.create({ title: 'too short' })).rejects.toThrow(BadRequestException);
      expect(listingsServiceMock.create).not.toHaveBeenCalled();
    });

    it('guard denies activation when the internal token header is absent', async () => {
      await expect(guard.canActivate(makeContext({}))).rejects.toThrow(UnauthorizedException);
    });

    it('guard denies activation when the internal token header is wrong', async () => {
      await expect(
        guard.canActivate(makeContext({ 'x-internal-token': 'nope' })),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('guard allows activation when the internal token header matches', async () => {
      await expect(
        guard.canActivate(makeContext({ 'x-internal-token': 'kejalens_local_dev_internal' })),
      ).resolves.toBe(true);
    });
  });

  describe('PATCH /listings/:id', () => {
    it('updates and returns the listing for a valid guarded body', async () => {
      const updated = { id: 'listing-1', status: 'PUBLISHED' };
      listingsServiceMock.update.mockResolvedValue(updated);

      const result = await controller.update('listing-1', { status: 'PUBLISHED' });

      expect(listingsServiceMock.update).toHaveBeenCalledWith('listing-1', { status: 'PUBLISHED' });
      expect(result).toEqual(updated);
    });
  });
});
