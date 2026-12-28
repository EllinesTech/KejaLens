import { BadRequestException, NotFoundException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { PaymentsService } from './payments.service';
import { ActivationService } from './activation.service';
import { writeDocument } from '../storage/document-store';

// ---------------------------------------------------------------------------
// Mock getEnv — called by the service directly (not via NestJS DI), so the
// module must be mocked before PaymentsService is imported.
// ---------------------------------------------------------------------------
jest.mock('../config/env', () => ({
  getEnv: jest.fn(() => ({
    NODE_ENV: 'test',
    DOCUMENT_ENCRYPTION_KEY: '0'.repeat(64),
    PAYSTACK_SECRET_KEY: 'sk_test_mock',
    PAYSTACK_PUBLIC_KEY: '',
    PAYSTACK_BASE_URL: 'https://api.paystack.co',
    PAYSTACK_WEBHOOK_SECRET: 'whsec_mock',
    PAYSTACK_LIVE_SECRET_KEY: '',
    PAYPAL_CLIENT_ID: 'paypal-mock-id',
    PAYPAL_CLIENT_SECRET: 'paypal-mock-secret',
    PAYPAL_MODE: 'sandbox',
    PAYPAL_BASE_URL: 'https://api-m.sandbox.paypal.com',
    PAYPAL_WEBHOOK_ID: '',
    PAYMENTS_DEFAULT_PRIMARY: 'PAYSTACK',
    API_BASE_URL: 'https://api.example.com',
  })),
}));

// Mock the encrypted document store so Pochi screenshot writes stay offline.
jest.mock('../storage/document-store', () => ({
  writeDocument: jest.fn(),
}));

const writeDocumentMock = writeDocument as unknown as jest.Mock;

// ---------------------------------------------------------------------------
// Mock global fetch — every provider HTTP call (Paystack, PayPal) goes through
// the platform fetch and never leaves the test process.
// ---------------------------------------------------------------------------
const mockFetch = jest.fn();
global.fetch = mockFetch as typeof fetch;

// ---------------------------------------------------------------------------
// Minimal PrismaService mock — only the models/methods the payments layer calls.
// ---------------------------------------------------------------------------
const providerConfigs: Record<string, { enabled: boolean; mode: string }> = {
  PAYSTACK: { enabled: false, mode: 'TEST' },
  PAYPAL: { enabled: false, mode: 'TEST' },
  POCHI: { enabled: false, mode: 'TEST' },
  EQUITY: { enabled: false, mode: 'TEST' },
};

const prismaMock = {
  subscriptionPackage: {
    findUnique: jest.fn(),
    update: jest.fn(),
  },
  payment: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    groupBy: jest.fn(),
  },
  subscription: {
    findFirst: jest.fn(),
    create: jest.fn(),
    updateMany: jest.fn(),
  },
  paymentSettings: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  paymentProviderConfig: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  user: {
    findUnique: jest.fn(),
  },
};

const notificationsMock = { dispatch: jest.fn() };
const auditMock = { log: jest.fn() };

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------
function fakePackage(overrides: Record<string, unknown> = {}) {
  return {
    id: 'pkg-1',
    name: 'Basic',
    active: true,
    priceKes: '500.00',
    currency: 'KES',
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
    provider: 'PAYSTACK',
    providerRef: 'ref_123',
    reference: 'KLX-TESTREF',
    mode: 'TEST',
    amountKes: '500.00',
    currency: 'KES',
    status: 'PENDING',
    processedAt: null,
    subscriptionId: null,
    createdAt: new Date(),
    ...overrides,
  };
}

function fetchOk(json: unknown) {
  return { ok: true, status: 200, json: async () => json };
}

function enableProvider(provider: string, mode = 'TEST') {
  providerConfigs[provider] = { enabled: true, mode };
}

function wireDefaults() {
  prismaMock.paymentSettings.findUnique.mockResolvedValue({
    singleton: 'default',
    primaryProvider: 'PAYSTACK',
    testMode: true,
    pochiInstructions: null,
    equityPaybill: null,
  });
  prismaMock.paymentProviderConfig.findUnique.mockImplementation(
    async (args: { where: { provider: string } }) => ({
      id: `cfg-${args.where.provider}`,
      provider: args.where.provider,
      enabled: providerConfigs[args.where.provider]?.enabled ?? false,
      mode: providerConfigs[args.where.provider]?.mode ?? 'TEST',
      credentialsEncrypted: null,
      liveConfiguredAt: null,
      updatedBy: null,
    }),
  );
  prismaMock.user.findUnique.mockResolvedValue({ id: 'user-1', email: 'user@example.com' });
  prismaMock.subscriptionPackage.findUnique.mockResolvedValue(fakePackage());
  prismaMock.payment.findUnique.mockResolvedValue(
    fakePayment({ package: fakePackage() }) as never,
  );
  prismaMock.payment.updateMany.mockResolvedValue({ count: 1 });
  prismaMock.payment.update.mockResolvedValue(fakePayment() as never);
  prismaMock.subscription.updateMany.mockResolvedValue({ count: 0 });
  prismaMock.subscription.create.mockResolvedValue({ id: 'sub-1' });
  prismaMock.payment.count.mockResolvedValue(1);
  prismaMock.payment.findMany.mockResolvedValue([]);
}

function auditActions(): string[] {
  return auditMock.log.mock.calls.map((call) => call[0].action as string);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('PaymentsService', () => {
  let service: PaymentsService;
  let activation: ActivationService;

  beforeEach(() => {
    jest.clearAllMocks();
    providerConfigs.PAYSTACK = { enabled: false, mode: 'TEST' };
    providerConfigs.PAYPAL = { enabled: false, mode: 'TEST' };
    providerConfigs.POCHI = { enabled: false, mode: 'TEST' };
    providerConfigs.EQUITY = { enabled: false, mode: 'TEST' };
    activation = new ActivationService(prismaMock as never, notificationsMock as never, auditMock as never);
    service = new PaymentsService(
      prismaMock as never,
      notificationsMock as never,
      auditMock as never,
      activation,
    );
    wireDefaults();
  });

  // ─── settings / methods ───────────────────────────────────────────────────

  describe('listMethods', () => {
    it('lists all four providers with masked metadata and no secrets', async () => {
      const result = await service.listMethods();

      expect(result.primaryProvider).toBe('PAYSTACK');
      expect(result.testMode).toBe(true);
      expect(result.methods.map((m: { provider: string }) => m.provider)).toEqual([
        'PAYSTACK',
        'PAYPAL',
        'POCHI',
        'EQUITY',
      ]);
      expect(result.methods.every((m: { enabled: boolean }) => m.enabled === false)).toBe(true);
      expect(JSON.stringify(result)).not.toContain('sk_test_mock');
    });

    it('reports Equity unconfigured while no paybill is set', async () => {
      const result = await service.listMethods();
      const equity = result.methods.find(
        (m: { provider: string }) => m.provider === 'EQUITY',
      ) as { equityConfigured?: boolean } | undefined;
      expect(equity?.equityConfigured).toBe(false);
    });
  });

  // ─── order creation ───────────────────────────────────────────────────────

  describe('createOrder', () => {
    it('creates a pending payment with a unique KLX reference on the primary provider', async () => {
      prismaMock.payment.create.mockResolvedValue(
        fakePayment({ reference: 'KLX-CREATED', providerRef: 'KLX-CREATED' }) as never,
      );

      const result = await service.createOrder('user-1', 'pkg-1');

      expect(result.paymentId).toBe('pay-1');
      expect(result.status).toBe('PENDING');
      const data = prismaMock.payment.create.mock.calls[0][0].data;
      expect(data.provider).toBe('PAYSTACK');
      expect(data.status).toBe('PENDING');
      expect(data.mode).toBe('TEST');
      expect(String(data.reference)).toMatch(/^KLX-/);
      expect(data.providerRef).toBe(data.reference);
      expect(data.amountKes).toBe('500.00');
      expect(data.currency).toBe('KES');
    });

    it('throws NotFoundException for an unknown or inactive package', async () => {
      prismaMock.subscriptionPackage.findUnique.mockResolvedValue(null);

      await expect(service.createOrder('user-1', 'nope')).rejects.toThrow(NotFoundException);
      expect(prismaMock.payment.create).not.toHaveBeenCalled();
    });
  });

  // ─── provider dispatch ────────────────────────────────────────────────────

  describe('paystackInitiate', () => {
    it('rejects initiation when the provider is disabled', async () => {
      await expect(service.paystackInitiate('user-1', 'pay-1')).rejects.toThrow(
        BadRequestException,
      );
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('rejects initiation when the payment belongs to another user', async () => {
      enableProvider('PAYSTACK');
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ userId: 'someone-else' }) as never,
      );

      await expect(service.paystackInitiate('user-1', 'pay-1')).rejects.toThrow(
        'Payment belongs to another user',
      );
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('dispatches to Paystack and stores the returned transaction reference', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { reference: 'psp_ref_1', authorization_url: 'https://checkout.test/psp' } }),
      );

      const result = await service.paystackInitiate('user-1', 'pay-1');

      expect(result.authorizationUrl).toBe('https://checkout.test/psp');
      expect(result.provider).toBe('PAYSTACK');
      expect(result.status).toBe('PENDING');
      const update = prismaMock.payment.update.mock.calls[0][0];
      expect(update.data.providerRef).toBe('psp_ref_1');
      expect(update.data.mode).toBe('TEST');
      const initBody = JSON.parse(String(mockFetch.mock.calls[0][1].body));
      expect(initBody.amount).toBe(50000); // KES subunits
      expect(initBody.currency).toBe('KES');
      expect(initBody.reference).toBe('KLX-TESTREF');
    });
  });

  // ─── verification / activation matrix ─────────────────────────────────────

  describe('paystackVerify', () => {
    it('activates the subscription exactly once for a verified successful payment', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({
          status: true,
          data: { status: 'success', amount: 50000, currency: 'KES', reference: 'ref_123' },
        }),
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('CONFIRMED');
      expect(result.activated).toBe(true);
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
      const subData = prismaMock.subscription.create.mock.calls[0][0].data;
      expect(subData.status).toBe('ACTIVE');
      expect(subData.source).toBe('PAYMENT');
      expect(notificationsMock.dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ event: 'PAYMENT_CONFIRMED', userId: 'user-1' }),
      );
      expect(auditActions()).toContain('payments.activated');
      const statusUpdate = prismaMock.payment.update.mock.calls
        .map((call) => call[0].data)
        .find((data) => data.status === 'CONFIRMED');
      expect(statusUpdate).toBeDefined();
      expect(statusUpdate.verifiedAmountKes).toBe(500);
      expect(statusUpdate.verifiedCurrency).toBe('KES');
    });

    it('marks the payment FAILED when the provider reports failure', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { status: 'failed', amount: 50000, currency: 'KES' } }),
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('FAILED');
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      const failedUpdate = prismaMock.payment.update.mock.calls
        .map((call) => call[0].data)
        .find((data) => data.status === 'FAILED');
      expect(failedUpdate.failureReason).toBeDefined();
    });

    it('leaves the payment PENDING while provider verification is still ongoing', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { status: 'ongoing', amount: 50000, currency: 'KES' } }),
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('PENDING');
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
    });

    it('rejects a verified amount below the ordered amountKes', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { status: 'success', amount: 10000, currency: 'KES' } }),
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('FAILED');
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      expect(auditActions()).toContain('payments.rejected_amount_mismatch');
      const rejected = prismaMock.payment.update.mock.calls
        .map((call) => call[0].data)
        .find((data) => data.status === 'FAILED');
      expect(String(rejected.failureReason)).toContain('below the expected amount');
    });

    it('rejects a verified currency mismatch', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { status: 'success', amount: 50000, currency: 'USD' } }),
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('FAILED');
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      expect(auditActions()).toContain('payments.rejected_currency_mismatch');
    });

    it('is a no-op for an already processed payment', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ status: 'CONFIRMED', processedAt: new Date(), package: fakePackage() }) as never,
      );

      const result = await service.paystackVerify('user-1', 'pay-1');

      expect(result.status).toBe('CONFIRMED');
      expect(result.activated).toBe(true);
      expect(mockFetch).not.toHaveBeenCalled();
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      expect(prismaMock.payment.updateMany).not.toHaveBeenCalled();
    });
  });

  // ─── webhooks ─────────────────────────────────────────────────────────────

  describe('paystackWebhook', () => {
    const rawBody = JSON.stringify({
      event: 'charge.success',
      data: { reference: 'ref_123', amount: 50000, currency: 'KES' },
    });

    function signatureFor(body: string, secret = 'whsec_mock'): string {
      return createHmac('sha512', secret).update(body, 'utf8').digest('hex');
    }

    it('rejects an invalid HMAC-SHA512 signature', async () => {
      await expect(service.paystackWebhook(rawBody, 'deadbeef')).rejects.toThrow(
        BadRequestException,
      );
      expect(prismaMock.payment.findFirst).not.toHaveBeenCalled();
    });

    it('ignores non-success events even with a valid signature', async () => {
      const body = JSON.stringify({ event: 'charge.disbursed', data: { reference: 'ref_123' } });
      await expect(service.paystackWebhook(body, signatureFor(body))).resolves.toEqual({
        received: true,
      });
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
    });

    it('activates once and treats duplicate delivery as a no-op', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValue(
        fetchOk({
          status: true,
          data: { status: 'success', amount: 50000, currency: 'KES', reference: 'ref_123' },
        }),
      );
      prismaMock.payment.findFirst.mockResolvedValue(
        fakePayment({ package: fakePackage() }) as never,
      );

      const first = (await service.paystackWebhook(rawBody, signatureFor(rawBody))) as {
        status?: string;
        activated?: boolean;
      };
      expect(first.status).toBe('CONFIRMED');
      expect(first.activated).toBe(true);
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);

      // Duplicate delivery: the payment is already confirmed.
      prismaMock.payment.findFirst.mockResolvedValue(
        fakePayment({ status: 'CONFIRMED', processedAt: new Date(), package: fakePackage() }) as never,
      );
      const second = await service.paystackWebhook(rawBody, signatureFor(rawBody));
      expect(second).toEqual({ received: true });
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
    });

    it('does not double-activate when the processedAt claim loses the race', async () => {
      enableProvider('PAYSTACK');
      mockFetch.mockResolvedValue(
        fetchOk({
          status: true,
          data: { status: 'success', amount: 50000, currency: 'KES', reference: 'ref_123' },
        }),
      );
      prismaMock.payment.findFirst.mockResolvedValue(
        fakePayment({ package: fakePackage() }) as never,
      );
      prismaMock.payment.updateMany.mockResolvedValue({ count: 0 });

      const result = (await service.paystackWebhook(rawBody, signatureFor(rawBody))) as {
        status?: string;
        activated?: boolean;
        reason?: string;
      };

      expect(result.status).toBe('CONFIRMED');
      expect(result.activated).toBe(false);
      expect(result.reason).toBe('already_processed');
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
    });
  });

  // ─── PayPal ───────────────────────────────────────────────────────────────

  describe('paypalCapture', () => {
    it('captures server-side and activates after verified completion', async () => {
      providerConfigs.PAYPAL = { enabled: true, mode: 'TEST' };
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ provider: 'PAYPAL', providerRef: 'PAYID-1', package: fakePackage() }) as never,
      );
      mockFetch
        .mockResolvedValueOnce(fetchOk({ access_token: 'paypal_token' }))
        .mockResolvedValueOnce(
          fetchOk({
            id: 'PAYID-1',
            status: 'COMPLETED',
            purchase_units: [
              {
                amount: { currency_code: 'KES', value: '500.00' },
                payments: { captures: [{ id: 'cap-1', status: 'COMPLETED', amount: { currency_code: 'KES', value: '500.00' } }] },
              },
            ],
          }),
        );

      const result = await service.paypalCapture('user-1', 'pay-1');

      expect(result.status).toBe('CONFIRMED');
      expect(result.activated).toBe(true);
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
    });
  });

  // ─── Pochi la Biashara ────────────────────────────────────────────────────

  describe('pochiSubmit', () => {
    // Minimal valid PNG buffer (magic bytes: 89 50 4E 47)
    const PNG_BUFFER = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(32, 3)]);

    it('records the customer reference and screenshot but never activates', async () => {
      writeDocumentMock.mockResolvedValue(undefined);

      const result = await service.pochiSubmit('user-1', {
        paymentId: 'pay-1',
        customerSubmittedRef: 'SBX12345678',
        screenshot: { buffer: PNG_BUFFER },
      });

      expect(result.status).toBe('PENDING');
      expect(writeDocumentMock).toHaveBeenCalledTimes(1);
      const update = prismaMock.payment.update.mock.calls[0][0];
      expect(update.data.provider).toBe('POCHI');
      expect(update.data.customerSubmittedRef).toBe('SBX12345678');
      expect(String(update.data.screenshotKey)).toMatch(/^private\/payments\/pay-1\//);
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      expect(auditActions()).toContain('payments.pochi_submitted');
    });

    it('rejects a screenshot with no recognisable magic bytes', async () => {
      await expect(
        service.pochiSubmit('user-1', {
          paymentId: 'pay-1',
          customerSubmittedRef: 'SBX12345678',
          screenshot: { buffer: Buffer.from('not-an-image') },
        }),
      ).rejects.toThrow(BadRequestException);

      expect(writeDocumentMock).not.toHaveBeenCalled();
    });

    it('rejects a screenshot that exceeds 10 MB', async () => {
      const big = Buffer.concat([PNG_BUFFER, Buffer.alloc(10 * 1024 * 1024 + 1)]);

      await expect(
        service.pochiSubmit('user-1', {
          paymentId: 'pay-1',
          customerSubmittedRef: 'SBX12345678',
          screenshot: { buffer: big },
        }),
      ).rejects.toThrow(BadRequestException);

      expect(writeDocumentMock).not.toHaveBeenCalled();
    });

    it('rejects a RIFF container that is not WebP (WAV audio)', async () => {
      const wav = Buffer.concat([
        Buffer.from('RIFF'),
        Buffer.alloc(4),
        Buffer.from('WAVE'),
        Buffer.alloc(24, 6),
      ]);
      await expect(
        service.pochiSubmit('user-1', {
          paymentId: 'pay-1',
          customerSubmittedRef: 'SBX12345678',
          screenshot: { buffer: wav },
        }),
      ).rejects.toThrow(BadRequestException);
      expect(writeDocumentMock).not.toHaveBeenCalled();
    });
    it('accepts a WebP screenshot that matches the PrivateDocs allowlist', async () => {
      writeDocumentMock.mockResolvedValue(undefined);
      const webp = Buffer.concat([
        Buffer.from('RIFF'),
        Buffer.alloc(4),
        Buffer.from('WEBP'),
        Buffer.alloc(24, 5),
      ]);

      await service.pochiSubmit('user-1', {
        paymentId: 'pay-1',
        customerSubmittedRef: 'SBX12345678',
        screenshot: { buffer: webp },
      });

      expect(writeDocumentMock).toHaveBeenCalledTimes(1);
      expect(String(writeDocumentMock.mock.calls[0][1])).toMatch(/^private\/payments\//);
    });
  });

  // ─── Super Admin manual review ────────────────────────────────────────────

  describe('admin manual review', () => {
    it('admin approval of a Pochi payment activates through the same verified checks', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ provider: 'POCHI', package: fakePackage() }) as never,
      );

      const result = await service.adminApproveManualPayment('admin-1', 'pay-1', 'verified receipt');

      expect(result.status).toBe('CONFIRMED');
      expect(result.activated).toBe(true);
      expect(prismaMock.subscription.create).toHaveBeenCalledTimes(1);
      const reviewUpdate = prismaMock.payment.update.mock.calls
        .map((call) => call[0].data)
        .find((data) => data.reviewedBy === 'admin-1');
      expect(reviewUpdate).toBeDefined();
    });

    it('admin rejection never activates and records review fields', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ provider: 'POCHI' }) as never,
      );

      const result = await service.adminRejectManualPayment('admin-1', 'pay-1', 'reference not found');

      expect(result.status).toBe('FAILED');
      expect(result.activated).toBe(false);
      expect(prismaMock.subscription.create).not.toHaveBeenCalled();
      const rejected = prismaMock.payment.update.mock.calls[0][0].data;
      expect(rejected.status).toBe('FAILED');
      expect(String(rejected.failureReason)).toContain('admin rejection');
      expect(rejected.reviewedBy).toBe('admin-1');
      expect(auditActions()).toContain('payments.rejected');
    });
  });

  // ─── refunds ──────────────────────────────────────────────────────────────

  describe('adminRefundPayment', () => {
    it('records refundStatus and refundedAt for a confirmed Paystack payment', async () => {
      prismaMock.payment.findUnique.mockResolvedValue(
        fakePayment({ status: 'CONFIRMED' }) as never,
      );
      mockFetch.mockResolvedValueOnce(
        fetchOk({ status: true, data: { status: 'processed', refund_reference: 'rfd-1' } }),
      );

      const result = await service.adminRefundPayment('admin-1', 'pay-1');

      expect(result.refundStatus).toBe('processed');
      const update = prismaMock.payment.update.mock.calls[0][0].data;
      expect(update.refundStatus).toBe('processed');
      expect(update.refundedAt).toBeDefined();
      expect(update.status).toBe('REFUNDED');
      expect(auditActions()).toContain('payments.refund_requested');
    });
  });

  // ─── admin settings ───────────────────────────────────────────────────────

  describe('adminUpdateSettings', () => {
    it('rejects a primary provider that is not enabled', async () => {
      enableProvider('PAYPAL');

      await expect(
        service.adminUpdateSettings('admin-1', { primaryProvider: 'PAYSTACK' }),
      ).rejects.toThrow('primary payment provider must be enabled');
    });

    it('rejects live mode without stored live credentials', async () => {
      await expect(
        service.adminUpdateSettings('admin-1', {
          providers: [{ provider: 'PAYSTACK', enabled: true, mode: 'LIVE' }],
        }),
      ).rejects.toThrow('Live credentials are required');
    });

    it('persists settings, audits the change and returns a masked shape', async () => {
      enableProvider('PAYSTACK');

      const result = await service.adminUpdateSettings('admin-1', {
        primaryProvider: 'PAYSTACK',
        testMode: true,
        pochiInstructions: 'Send via Pochi to +254748255466',
      });

      expect(result.primaryProvider).toBe('PAYSTACK');
      expect(prismaMock.paymentSettings.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { singleton: 'default' },
          data: expect.objectContaining({ primaryProvider: 'PAYSTACK', testMode: true }),
        }),
      );
      expect(auditActions()).toContain('payments.settings_updated');
      const serialized = JSON.stringify(result);
      expect(serialized).not.toContain('credentialsEncrypted');
      expect(serialized).not.toContain('sk_test_mock');
    });
  });

  // ─── subscription lookup / history ────────────────────────────────────────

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

      expect(result?.status).toBe('ACTIVE');
      expect(result?.package).toBeDefined();
    });

    it('returns null when no active subscription exists', async () => {
      prismaMock.subscription.findFirst.mockResolvedValue(null);
      expect(await service.getCurrentSubscription('user-1')).toBeNull();
    });
  });

  describe('getPaymentHistory', () => {
    it('returns paginated newest-first history', async () => {
      const payments = [
        fakePayment({ id: 'pay-2' }),
        fakePayment({ id: 'pay-1' }),
      ];
      prismaMock.payment.count.mockResolvedValue(2);
      prismaMock.payment.findMany.mockResolvedValue(payments);

      const result = await service.getPaymentHistory('user-1', 1, 10);

      expect(result.data).toHaveLength(2);
      expect(result.meta).toEqual({ total: 2, page: 1, limit: 10, pages: 1 });
      expect(prismaMock.payment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { createdAt: 'desc' }, where: { userId: 'user-1' } }),
      );
    });
  });
});
