import { HttpException } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard';

type AnyRecord = Record<string, unknown>;

class FakePrisma {
  rateLimitCounter = {
    findUnique: jest.fn() as unknown as jest.Mock,
    upsert: jest.fn() as unknown as jest.Mock,
  };
}

class FakeReflector {
  constructor(private readonly options: AnyRecord | undefined) {}
  getAllAndOverride = jest.fn().mockImplementation(() => this.options);
}

function executionContext(req: AnyRecord, handlerName: string) {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({ header: jest.fn() }),
    }),
    getHandler: () => ({ name: handlerName }),
    getClass: () => undefined,
  } as never;
}

function makeGuard(options: AnyRecord | undefined) {
  const prisma = new FakePrisma();
  const guard = new RateLimitGuard(new FakeReflector(options) as never, prisma as never);
  return { guard, prisma };
}

describe('RateLimitGuard', () => {
  it('passes and records a hit when the budget is not exhausted', async () => {
    const { guard, prisma } = makeGuard({ window: 3600, max: 3 });
    prisma.rateLimitCounter.findUnique.mockResolvedValue({ count: 1 });

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.upsert).toHaveBeenCalledTimes(1);
  });

  it('throws 429 once the per-IP budget is exhausted (public enquiry path)', async () => {
    // Mirrors the listings enquiry decorator: window 3600, max 3, raw-IP key.
    const { guard, prisma } = makeGuard({
      window: 3600,
      max: 3,
      keyFn: (req: AnyRecord) => req.ip ?? 'unknown',
    });
    prisma.rateLimitCounter.findUnique.mockImplementation(
      async (args: { where: { key_windowStart: { key: string; windowStart: Date } } }) => {
        const { key, windowStart } = args.where.key_windowStart;
        expect(key).toBe('203.0.113.9');
        const bucketMs = 3600 * 1000;
        const expectedStart = new Date(Math.floor(Date.now() / bucketMs) * bucketMs);
        expect(windowStart.getTime()).toBe(expectedStart.getTime());
        return { count: 3 };
      },
    );

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).rejects.toThrow(HttpException);

    expect(prisma.rateLimitCounter.upsert).not.toHaveBeenCalled();
  });

  it('shares the raw-IP counter namespace used by the Ellinea AI enquiry budget', async () => {
    // The AI path (EllineaAiService.enforceEnquiryBudget) reads/writes the
    // raw request IP as its counter key with the same 3600s window. This test
    // pins the guard's public-path key to the identical namespace so both
    // paths draw from one per-IP budget.
    const { guard, prisma } = makeGuard({
      window: 3600,
      max: 3,
      keyFn: (req: AnyRecord) => req.ip ?? 'unknown',
    });
    prisma.rateLimitCounter.findUnique.mockResolvedValue(null);

    await expect(
      guard.canActivate(executionContext({ ip: '198.51.100.7', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          key_windowStart: expect.objectContaining({ key: '198.51.100.7' }),
        },
        update: { count: { increment: 1 } },
      }),
    );
  });
});
