import { HttpException } from '@nestjs/common';
import { RateLimitGuard } from './rate-limit.guard';

type AnyRecord = Record<string, unknown>;

class FakePrisma {
  rateLimitCounter = {
    updateMany: jest.fn() as unknown as jest.Mock,
    create: jest.fn() as unknown as jest.Mock,
    // Keep findUnique/upsert in mock so old call sites won't explode during
    // any residual calls, but the guard itself no longer uses them.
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
  it('passes and records a hit via updateMany when an under-cap row exists', async () => {
    const { guard, prisma } = makeGuard({ window: 3600, max: 3 });
    // updateMany returns 1 updated row (under-cap row existed)
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.updateMany).toHaveBeenCalledTimes(1);
    expect(prisma.rateLimitCounter.create).not.toHaveBeenCalled();
  });

  it('creates a new row when no existing row matches (first request in window)', async () => {
    const { guard, prisma } = makeGuard({ window: 3600, max: 3 });
    // updateMany returns 0 — no existing under-cap row
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
    prisma.rateLimitCounter.create.mockResolvedValue({ key: '203.0.113.9', count: 1 });

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.create).toHaveBeenCalledTimes(1);
  });

  it('throws 429 once the per-IP budget is exhausted (public enquiry path)', async () => {
    // Mirrors the listings enquiry decorator: window 3600, max 3, raw-IP key.
    const { guard, prisma } = makeGuard({
      window: 3600,
      max: 3,
      keyFn: (req: AnyRecord) => req.ip ?? 'unknown',
    });
    // updateMany: 0 rows updated (row exists but count >= max)
    prisma.rateLimitCounter.updateMany.mockImplementation(
      async (args: { where: { key: string; windowStart: Date; count: { lt: number } } }) => {
        expect(args.where.key).toBe('203.0.113.9');
        const bucketMs = 3600 * 1000;
        const expectedStart = new Date(Math.floor(Date.now() / bucketMs) * bucketMs);
        expect(args.where.windowStart.getTime()).toBe(expectedStart.getTime());
        return { count: 0 };
      },
    );
    // create fails with the unique violation (row already exists at cap)
    prisma.rateLimitCounter.create.mockRejectedValue(
      Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
    );
    // Verification read confirms the row verifiably sits at the cap.
    prisma.rateLimitCounter.findUnique.mockResolvedValue({ count: 3 });

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).rejects.toThrow(HttpException);

    expect(prisma.rateLimitCounter.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.rateLimitCounter.create).toHaveBeenCalledTimes(1);
  });
  it('allows the loser of a first-window create race when the winner row is under the cap', async () => {
    const { guard, prisma } = makeGuard({ window: 60, max: 10 });
    // updateMany: no row yet; the concurrent create wins; the retry updateMany
    // then increments the winner's under-cap row — allow and count it.
    prisma.rateLimitCounter.updateMany
      .mockResolvedValueOnce({ count: 0 })
      .mockResolvedValueOnce({ count: 1 });
    prisma.rateLimitCounter.create.mockRejectedValue(
      Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
    );

    await expect(
      guard.canActivate(executionContext({ ip: '10.0.0.2', headers: {} }, 'chat')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.updateMany).toHaveBeenCalledTimes(2);
  });

  it('rejects after a create-race P2002 only when the re-read row is verifiably at the cap', async () => {
    const { guard, prisma } = makeGuard({ window: 3600, max: 3 });
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
    prisma.rateLimitCounter.create.mockRejectedValue(
      Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
    );
    prisma.rateLimitCounter.findUnique.mockResolvedValue({ count: 3 });

    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).rejects.toThrow(HttpException);

    expect(prisma.rateLimitCounter.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          key_windowStart: expect.objectContaining({
            key: expect.stringContaining('203.0.113.9'),
          }),
        }),
      }),
    );
  });

  it('allows an uncounted request when counter accounting fails transiently (non-P2002)', async () => {
    const { guard, prisma } = makeGuard({ window: 3600, max: 3 });
    // updateMany matched nothing and the create fallback failed with a
    // transient database error — the request was never counted, so it must
    // not be answered with a 429 for a cap that was never reached.
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
    prisma.rateLimitCounter.create.mockRejectedValue(new Error('connection reset'));
    await expect(
      guard.canActivate(executionContext({ ip: '203.0.113.9', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);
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
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 1 });

    await expect(
      guard.canActivate(executionContext({ ip: '198.51.100.7', headers: {} }, 'createEnquiry')),
    ).resolves.toBe(true);

    expect(prisma.rateLimitCounter.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ key: '198.51.100.7' }),
        data: { count: { increment: 1 } },
      }),
    );
  });

  it('two concurrent activations each consume one increment (atomic path)', async () => {
    const { guard, prisma } = makeGuard({ window: 60, max: 10 });
    // Both calls get an under-cap updateMany hit
    prisma.rateLimitCounter.updateMany.mockResolvedValue({ count: 1 });

    const ctx = executionContext({ ip: '10.0.0.1', headers: {} }, 'chat');
    const [r1, r2] = await Promise.all([guard.canActivate(ctx), guard.canActivate(ctx)]);

    expect(r1).toBe(true);
    expect(r2).toBe(true);
    expect(prisma.rateLimitCounter.updateMany).toHaveBeenCalledTimes(2);
    expect(prisma.rateLimitCounter.create).not.toHaveBeenCalled();
  });
});
