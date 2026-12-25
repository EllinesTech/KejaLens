import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PaymentsService } from './payments.service';

// ---------------------------------------------------------------------------
// Mock getEnv — called by the service directly (not via NestJS DI), so we
// must mock the module before importing PaymentsService.
// ---------------------------------------------------------------------------
jest.mock('../config/env', () => ({
  getEnv: jest.fn(() => ({
    STRIPE_SECRET_KEY: 'sk_test_mock',
    STRIPE_WEBHOOK_SECRET: 'whsec_mock',
    MPESA_CONSUMER_KEY: 'mpesa_key',
    MPESA_CONSUMER_SECRET: 'mpesa_secret',
    MPESA_SHORTCODE: '174379',
    MPESA_PASSKEY: 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
    API_BASE_URL: 'https://api.example.com',
  })),
  // The service also uses `env` proxy in one line; expose same values.
  env: new Proxy(
    {
      MPESA_SHORTCODE: '174379',
      MPESA_PASSKEY: 'bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919',
      API_BASE_URL: 'https://api.example.com',
    },
    {
      get(target, prop: string) {
        return (target as Record<string, string>)[prop];
      },
    },
  ),
}));

// ---------------------------------------------------------------------------
// Mock the Stripe SDK so no real HTTP calls are made.
// ---------------------------------------------------------------------------
const stripeWebhooksConstructEvent = jest.fn();
const stripeCheckoutSessionsCreate = jest.fn();

jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    checkout: {
      sessions: {
        create: stripeCheckoutSessionsCreate,
      },
    },
    webhooks: {
      constructEvent: stripeWebhooksConstructEvent,
    },
  }));
});

// ---------------------------------------------------------------------------
// Mock global fetch — used by getMpesaToken and mpesaInitiate STK push.
// ---------------------------------------------------------------------------
const mockFetch = jest.fn();
global.fetch = mockFetch as typeof fetch;

// ---------------------------------------------------------------------------
// Minimal PrismaService mock — only the models/methods PaymentsService calls.
// ---------------------------------------------------------------------------
const prismaMock = {
  subscriptionPackage: {
    findUnique: jest.fn(),
  },
  payment: {
    create: jest.fn(),
    update: jest.fn(),
    findUnique: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
  },
  subscription: {
    findFirst: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  user: {
    findUniqueOrThrow: jest.fn(),
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fakePackage(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pkg-1',
    name: 'Basic',
    active: true,
    priceKes: '500.00',
    priceUsd: null,
    listingQuota: 5,
    listingDurationDays: 30,
    ...overrides,
  };
}

function fakePayment(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pay-1',
    userId: 'user-1',
    packageId: 'pkg-1',
    provider: 'MPESA',
    amount: '500.00',
    currency: 'KES',
    status: 'PENDING',
    providerRef: 'ws_checkout_1',
    subscriptionId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Helpers for mocking fetch (OAuth token + STK push)
// ---------------------------------------------------------------------------
function mockMpesaFetch(stkResponseCode = '0') {
  mockFetch
    // First call: OAuth token
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ access_token: 'token_abc' }),
    })
    // Second call: STK push
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ResponseCode: stkResponseCode,
        CheckoutRequestID: 'ws_checkout_1',
        CustomerMessage: 'Success. Request accepted for processing.',
      }),
    });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PaymentsService', () => {
  let service: PaymentsService;

  beforeEach(() => {
    service = new PaymentsService(prismaMock as never, { dispatch: async () => undefined } as never);
    jest.clearAllMocks();
  });

  // ─── mpesaInitiate ─────────────────────────────────────────────────────────

  describe('mpesaInitiate', () => {
    it('creates a Payment row with status PENDING and returns checkoutRequestId', async () => {
      prismaMock.subscriptionPackage.findUnique.mockResolvedValue(fakePackage());
      mockMpesaFetch('0');
      prismaMock.payment.create.mockResolvedValue(
        fakePayment({ providerRef: 'ws_checkout_1' }),
      );

      const result = await service.mpesaInitiate('user-1', 'pkg-1', '254712345678');

      expect(result.checkoutRequestId).toBe('ws_checkout_1');
      expect(prismaMock.payment.create).toHaveBeenCalledTimes(1);
      const createData = prismaMock.payment.create.mock.calls[0][0].data;
      expect(createData.status).toBe('PENDING');
      expect(createData.provider).toBe('MPESA');
      expect(createData.providerRef).toBe('ws_checkout_1');
    });

    it('throws NotFoundException when packageId is invalid', async () => {
      prismaMock.subscriptionPackage.findUnique.mockResolvedValue(null);

      await expect(
        service.mpesaInitiate('user-1', 'nonexistent-pkg', '254712345678'),
      ).rejects.toThrow(NotFoundException);

      expect(prismaMock.payment.create).not.toHaveBeenCalled();
    });
  });

  // ─── mpesaCallback ─────────────────────────────────────────────────────────

  describe('mpesaCallback', () => {
    it('on ResultCode=0, sets Payment status=CONFIRMED and creates active Subscription', async () => {
      const payment = fakePayment();
      prismaMock.payment.findUnique.mockResolvedValue(payment);
      prismaMock.payment.update.mockResolvedValue({ ...payment, status: 'CONFIRMED' });

      // createOrRenewSubscription path
      prismaMock.subscriptionPackage.findUnique.mockResolvedValue(fakePackage());
      prismaMock.subscription.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.subscription.create.mockResolvedValue({ id: 'sub-1' });
      prismaMock.payment.update.mockResolvedValue({});

      const body = {
        Body: {
          stkCallback: {
            CheckoutRequestID: 'ws_checkout_1',
            ResultCode: 0,
          },
        },
      };

      const result = await service.mpesaCallback(body);

      expect(result).toEqual({ ResultCode: 0, ResultDesc: 'Accepted' });

      // Payment marked CONFIRMED
      const updateCalls = prismaMock.payment.update.mock.calls;
      const confirmedCall = updateCalls.find(
        (call) => call[0].data?.status === 'CONFIRMED',
      );
      expect(confirmedCall).toBeDefined();

      // Subscription created
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
      const subData = prismaMock.subscription.create.mock.calls[0][0].data;
      expect(subData.status).toBe('ACTIVE');
    });

    it('on ResultCode!=0, sets Payment status=FAILED', async () => {
      const payment = fakePayment();
      prismaMock.payment.findUnique.mockResolvedValue(payment);
      prismaMock.payment.update.mockResolvedValue({ ...payment, status: 'FAILED' });

      const body = {
        Body: {
          stkCallback: {
            CheckoutRequestID: 'ws_checkout_1',
            ResultCode: 1032, // cancelled by user
          },
        },
      };

      await service.mpesaCallback(body);

      expect(prismaMock.payment.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ status: 'FAILED' }) }),
      );
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
    });

    it('ignores unknown CheckoutRequestID gracefully', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(null);

      const body = {
        Body: {
          stkCallback: {
            CheckoutRequestID: 'unknown_ref_xyz',
            ResultCode: 0,
          },
        },
      };

      const result = await service.mpesaCallback(body);

      expect(result).toEqual({ ResultCode: 0, ResultDesc: 'Accepted' });
      expect(prismaMock.payment.update).not.toHaveBeenCalled();
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
    });
  });

  // ─── stripeWebhook ─────────────────────────────────────────────────────────

  describe('stripeWebhook', () => {
    it('on checkout.session.completed, sets Payment CONFIRMED and activates Subscription', async () => {
      const fakeEvent = {
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_test_1',
            metadata: { userId: 'user-1', packageId: 'pkg-1' },
          },
        },
      };
      stripeWebhooksConstructEvent.mockReturnValue(fakeEvent);

      const payment = fakePayment({ provider: 'STRIPE', providerRef: 'cs_test_1' });
      prismaMock.payment.findUnique.mockResolvedValue(payment);
      prismaMock.payment.update.mockResolvedValue({ ...payment, status: 'CONFIRMED' });

      // createOrRenewSubscription path
      prismaMock.subscriptionPackage.findUnique.mockResolvedValue(fakePackage());
      prismaMock.subscription.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.subscription.create.mockResolvedValue({ id: 'sub-2' });

      const result = await service.stripeWebhook(
        Buffer.from('raw_body'),
        'stripe_sig_header',
      );

      expect(result).toEqual({ received: true });

      const updateCalls = prismaMock.payment.update.mock.calls;
      const confirmedCall = updateCalls.find(
        (call) => call[0].data?.status === 'CONFIRMED',
      );
      expect(confirmedCall).toBeDefined();

      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
      const subData = prismaMock.subscription.create.mock.calls[0][0].data;
      expect(subData.status).toBe('ACTIVE');
    });

    it('throws BadRequestException when Stripe signature is invalid', async () => {
      stripeWebhooksConstructEvent.mockImplementation(() => {
        throw new Error('No signatures found matching the expected signature for payload.');
      });

      await expect(
        service.stripeWebhook(Buffer.from('tampered_body'), 'bad_sig'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  // ─── subscriptionCurrent ───────────────────────────────────────────────────

  describe('getCurrentSubscription', () => {
    it('returns the active subscription with package details', async () => {
      const sub = {
        id: 'sub-1',
        userId: 'user-1',
        status: 'ACTIVE',
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        package: fakePackage(),
      };
      prismaMock.subscription.findFirst.mockResolvedValue(sub);

      const result = await service.getCurrentSubscription('user-1');

      expect(result).not.toBeNull();
      expect(result?.status).toBe('ACTIVE');
      expect(result?.package).toBeDefined();
      expect(prismaMock.subscription.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: 'user-1', status: 'ACTIVE' }),
          include: { package: true },
        }),
      );
    });

    it('returns null when no active subscription exists', async () => {
      prismaMock.subscription.findFirst.mockResolvedValue(null);

      const result = await service.getCurrentSubscription('user-1');

      expect(result).toBeNull();
    });
  });

  // ─── paymentHistory ────────────────────────────────────────────────────────

  describe('getPaymentHistory', () => {
    it('returns paginated payments ordered newest-first', async () => {
      const payments = [
        { id: 'pay-3', createdAt: new Date('2024-03-01'), provider: 'MPESA', amount: '500', currency: 'KES', status: 'COMPLETED', package: { name: 'Basic' } },
        { id: 'pay-2', createdAt: new Date('2024-02-01'), provider: 'STRIPE', amount: '5', currency: 'USD', status: 'COMPLETED', package: { name: 'Pro' } },
        { id: 'pay-1', createdAt: new Date('2024-01-01'), provider: 'MPESA', amount: '500', currency: 'KES', status: 'FAILED', package: { name: 'Basic' } },
      ];
      prismaMock.payment.count.mockResolvedValue(3);
      prismaMock.payment.findMany.mockResolvedValue(payments);

      const result = await service.getPaymentHistory('user-1', 1, 10);

      expect(result.data).toHaveLength(3);
      expect(result.meta.total).toBe(3);
      expect(result.meta.page).toBe(1);
      expect(result.meta.limit).toBe(10);
      expect(result.meta.pages).toBe(1);

      // Verify query uses newest-first ordering
      expect(prismaMock.payment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
          where: { userId: 'user-1' },
        }),
      );
    });
  });
});
