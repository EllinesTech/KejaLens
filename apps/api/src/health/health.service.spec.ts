import { HealthService } from './health.service';

// Minimal stubs — only what HealthService actually calls.
const prismaMock = {
  $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
};

const searchMock = {
  ping: jest.fn().mockResolvedValue({ status: 'available', version: '1.12.0' }),
};

describe('HealthService', () => {
  let service: HealthService;

  beforeEach(() => {
    service = new HealthService(prismaMock as never, searchMock as never);
    jest.clearAllMocks();
  });

  describe('getHealth', () => {
    it('returns ok status with service name and timestamp', () => {
      const result = service.getHealth();
      expect(result.status).toBe('ok');
      expect(result.service).toBe('kejalens-api');
      expect(result.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });
  });

  describe('getDbHealth', () => {
    it('returns ok status when prisma query succeeds', async () => {
      const result = await service.getDbHealth();
      expect(result.status).toBe('ok');
      expect(typeof result.latencyMs).toBe('number');
      expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
    });

    it('returns error status when prisma query throws', async () => {
      prismaMock.$queryRaw.mockRejectedValueOnce(new Error('connection refused'));
      const result = await service.getDbHealth();
      expect(result.status).toBe('error');
      expect(result.error).toContain('connection refused');
    });
  });

  describe('getSearchHealth', () => {
    it('returns ok status when meilisearch ping succeeds', async () => {
      const result = await service.getSearchHealth();
      expect(result.status).toBe('available');
      expect(typeof result.latencyMs).toBe('number');
      expect(searchMock.ping).toHaveBeenCalledTimes(1);
    });

    it('returns error status when meilisearch ping throws', async () => {
      searchMock.ping.mockRejectedValueOnce(new Error('connection refused'));
      const result = await service.getSearchHealth();
      expect(result.status).toBe('error');
      expect(result.error).toContain('connection refused');
    });
  });
});
