import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { PaymentsAdminController } from './payments-admin.controller';
import { PaymentsService, assertSinglePrimary } from './payments.service';
import { ROLES_KEY } from '../common/roles.decorator';

// ---------------------------------------------------------------------------
// Contract tests: the Super Admin payment endpoints must carry SUPER_ADMIN
// role metadata, enforce the exactly-one-primary invariant and never expose
// credential material in a settings response.
// ---------------------------------------------------------------------------

describe('PaymentsAdminController', () => {
  const controller = new PaymentsAdminController({} as unknown as PaymentsService);

  it('declares the admin/payments route prefix', () => {
    expect(Reflect.getMetadata('path', PaymentsAdminController)).toBe('admin/payments');
  });

  it('carries @Roles("SUPER_ADMIN") on the controller class', () => {
    expect(Reflect.getMetadata(ROLES_KEY, PaymentsAdminController)).toEqual(['SUPER_ADMIN']);
  });

  it('keeps the manual review handlers on the controller surface', () => {
    const proto = PaymentsAdminController.prototype as unknown as Record<string, unknown>;
    expect(typeof proto.approvePayment).toBe('function');
    expect(typeof proto.rejectPayment).toBe('function');
    expect(typeof proto.refundPayment).toBe('function');
    expect(typeof proto.updatePackage).toBe('function');
    expect(typeof proto.upsertCredentials).toBe('function');
    expect(typeof proto.reportsSummary).toBe('function');
  });

  it('exposes only masked settings — no credentialsEncrypted or secret fields', async () => {
    const maskedService = {
      adminGetSettings: async () => ({
        primaryProvider: 'PAYSTACK',
        testMode: true,
        pochiInstructions: 'Pay via Pochi la Biashara.',
        equityPaybillConfigured: false,
        providers: [
          {
            provider: 'PAYSTACK',
            label: 'Paystack',
            enabled: true,
            mode: 'TEST',
            configured: true,
            primary: true,
          },
          {
            provider: 'PAYPAL',
            label: 'PayPal',
            enabled: false,
            mode: 'TEST',
            configured: false,
            primary: false,
          },
        ],
      }),
    } as unknown as PaymentsService;
    const maskedController = new PaymentsAdminController(maskedService);

    const settings = await maskedController.getSettings();
    const serialized = JSON.stringify(settings);

    expect(serialized).not.toContain('credentialsEncrypted');
    expect(serialized).not.toContain('secretKey');
    expect(serialized).not.toContain('clientSecret');
    expect(settings.primaryProvider).toBe('PAYSTACK');
    expect(settings.providers[0].configured).toBe(true);
    expect(typeof settings.providers[0].enabled).toBe('boolean');
  });

  it('rejects updates with zero primaries', () => {
    expect(() => assertSinglePrimary([])).toThrow(BadRequestException);
  });

  it('rejects updates with multiple primaries', () => {
    expect(() => assertSinglePrimary(['PAYSTACK', 'PAYPAL'])).toThrow(BadRequestException);
  });

  it('rejects unknown provider keys as primary', () => {
    expect(() => assertSinglePrimary(['INTASEND'])).toThrow(BadRequestException);
  });

  it('accepts exactly one known primary', () => {
    expect(assertSinglePrimary([undefined, 'PAYSTACK', null])).toBe('PAYSTACK');
  });

  it('controller wiring uses PaymentsService', () => {
    expect((controller as unknown as { payments: unknown }).payments).toBeDefined();
  });
});
