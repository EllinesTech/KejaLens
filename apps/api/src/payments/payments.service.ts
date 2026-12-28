import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { getEnv } from '../config/env';
import { NotificationService } from '../notifications/notification.service';
import { AuditService } from '../common/audit.service';
import { writeDocument } from '../storage/document-store';
import { decryptSecret, encryptSecret } from './credentials.crypto';
import {
  PaymentProviderKey,
  ProviderVerifyResult,
} from './providers/payment-provider.interface';
import { PaystackProvider } from './providers/paystack.provider';
import { PayPalProvider } from './providers/paypal.provider';
import { PochiProvider, POCHI_BUSINESS_NUMBER } from './providers/pochi.provider';
import { EquityProvider } from './providers/equity.provider';
import {
  ActivationService,
  ActivationSource,
} from './activation.service';

const PROVIDER_KEYS: PaymentProviderKey[] = ['PAYSTACK', 'PAYPAL', 'POCHI', 'EQUITY'];

const PROVIDER_LABELS: Record<PaymentProviderKey, string> = {
  PAYSTACK: 'Paystack',
  PAYPAL: 'PayPal',
  POCHI: 'Pochi la Biashara',
  EQUITY: 'Equity PayBill',
};

interface ProviderRuntime {
  provider: PaymentProviderKey;
  label: string;
  enabled: boolean;
  mode: 'TEST' | 'LIVE';
  configured: boolean;
  paystack?: PaystackProvider;
  paypal?: PayPalProvider;
  pochi?: PochiProvider;
  equity?: EquityProvider;
}

interface StoredCredentials {
  secretKey?: string;
  liveSecretKey?: string;
  webhookSecret?: string;
  clientId?: string;
  clientSecret?: string;
  webhookId?: string;
}

export interface AdminSettingsUpdate {
  primaryProvider?: string | string[];
  testMode?: boolean;
  pochiInstructions?: string;
  equityPaybill?: string | null;
  providers?: Array<{ provider: string; enabled: boolean; mode?: string }>;
}

export interface TransactionFilters {
  from?: string;
  to?: string;
  provider?: string;
  status?: string;
  userId?: string;
  page: number;
  limit: number;
}

// ── Screenshot validation ─────────────────────────────────────────────────────

// Mirrors the PrivateDocsService allowlist: PDF, JPEG, PNG, WebP.
const SCREENSHOT_ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const SCREENSHOT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB

const SCREENSHOT_MAGIC_BYTES: { mime: string; magic: Buffer }[] = [
  { mime: 'application/pdf', magic: Buffer.from('%PDF') },
  { mime: 'image/jpeg', magic: Buffer.from([0xff, 0xd8, 0xff]) },
  { mime: 'image/png', magic: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
  { mime: 'image/webp', magic: Buffer.from('RIFF') },
];

function sniffScreenshotMime(buf: Buffer): string | null {
  for (const { mime, magic } of SCREENSHOT_MAGIC_BYTES) {
    if (buf.subarray(0, magic.length).equals(magic)) return mime;
  }
  return null;
}

/** Validate a payment screenshot buffer before writing it to R2. */
export function validateScreenshotBuffer(buf: Buffer): void {
  if (buf.length > SCREENSHOT_MAX_BYTES) {
    throw new BadRequestException('Screenshot exceeds the 10 MB limit.');
  }
  const sniffed = sniffScreenshotMime(buf);
  if (!sniffed || !SCREENSHOT_ALLOWED_MIMES.has(sniffed)) {
    throw new BadRequestException(
      `Screenshot failed magic-byte validation. Permitted types: PDF, JPEG, PNG, WebP.`,
    );
  }
}

/**
 * Exactly one primary payment provider may exist at a time. Accepts the
 * request's primary candidates (string or list) and rejects zero or multiple
 * primaries before anything is persisted.
 */
export function assertSinglePrimary(candidates: Array<string | null | undefined>): string {
  const primaries = candidates.filter(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.length > 0,
  );
  if (primaries.length !== 1) {
    throw new BadRequestException('Exactly one primary payment provider is required');
  }
  if (!(PROVIDER_KEYS as string[]).includes(primaries[0])) {
    throw new BadRequestException(`Unknown payment provider "${primaries[0]}"`);
  }
  return primaries[0];
}

/**
 * PaymentsService — provider-agnostic orchestrator (Phase 1B Goal 2).
 *
 * Paystack is the default primary provider (test mode first); PayPal is
 * prepared but stays disabled until credentials exist; Pochi la Biashara is a
 * manual M-Pesa flow that only a Super Admin approval can confirm; Equity
 * PayBill is a disabled slot until its PayBill number is configured. Package
 * activation happens exclusively through ActivationService after independent
 * server-side provider verification with amount/currency/status checks.
 */
@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
    private readonly activation: ActivationService,
  ) {}

  // ---------------------------------------------------------------------------
  // Settings / configuration resolution
  // ---------------------------------------------------------------------------

  async getSettings() {
    const existing = await this.prisma.paymentSettings.findUnique({
      where: { singleton: 'default' },
    });
    if (existing) return existing;
    return this.prisma.paymentSettings.create({
      data: {
        singleton: 'default',
        primaryProvider: getEnv().PAYMENTS_DEFAULT_PRIMARY,
        testMode: true,
      },
    });
  }

  private async getProviderConfig(provider: PaymentProviderKey) {
    const existing = await this.prisma.paymentProviderConfig.findUnique({
      where: { provider },
    });
    if (existing) return existing;
    return this.prisma.paymentProviderConfig.create({
      data: { provider, enabled: false, mode: 'TEST' },
    });
  }

  private async decryptCredentials(
    provider: PaymentProviderKey,
  ): Promise<StoredCredentials> {
    const config = await this.getProviderConfig(provider);
    if (!config.credentialsEncrypted) return {};
    try {
      return JSON.parse(decryptSecret(config.credentialsEncrypted)) as StoredCredentials;
    } catch (err) {
      this.logger.warn(`Unable to decrypt credentials for ${provider}: ${err}`);
      return {};
    }
  }

  private async resolveProvider(
    provider: PaymentProviderKey,
  ): Promise<ProviderRuntime> {
    const settings = await this.getSettings();
    const config = await this.getProviderConfig(provider);
    const credentials = await this.decryptCredentials(provider);
    const env = getEnv();

    // Global testMode gates every provider: a provider row may say LIVE, but
    // live mode is only effective while the platform is not in test mode.
    const mode: 'TEST' | 'LIVE' =
      config.mode === 'LIVE' && !settings.testMode ? 'LIVE' : 'TEST';

    const runtime: ProviderRuntime = {
      provider,
      label: PROVIDER_LABELS[provider],
      enabled: config.enabled,
      mode,
      configured: false,
    };

    switch (provider) {
      case 'PAYSTACK': {
        const paystack = new PaystackProvider({
          secretKey: credentials.secretKey ?? env.PAYSTACK_SECRET_KEY,
          liveSecretKey: credentials.liveSecretKey ?? env.PAYSTACK_LIVE_SECRET_KEY,
          webhookSecret: credentials.webhookSecret ?? env.PAYSTACK_WEBHOOK_SECRET,
          baseUrl: env.PAYSTACK_BASE_URL,
          mode,
        });
        runtime.paystack = paystack;
        runtime.configured = paystack.isConfigured();
        break;
      }
      case 'PAYPAL': {
        const paypal = new PayPalProvider({
          clientId: credentials.clientId ?? env.PAYPAL_CLIENT_ID,
          clientSecret: credentials.clientSecret ?? env.PAYPAL_CLIENT_SECRET,
          webhookId: credentials.webhookId ?? env.PAYPAL_WEBHOOK_ID,
          baseUrl:
            mode === 'LIVE' ? 'https://api-m.paypal.com' : env.PAYPAL_BASE_URL,
          mode,
        });
        runtime.paypal = paypal;
        runtime.configured = paypal.isConfigured();
        break;
      }
      case 'POCHI': {
        const pochi = new PochiProvider({ instructions: settings.pochiInstructions });
        runtime.pochi = pochi;
        runtime.configured = pochi.isConfigured();
        break;
      }
      case 'EQUITY': {
        const equity = new EquityProvider({ paybill: settings.equityPaybill });
        runtime.equity = equity;
        runtime.configured = equity.isConfigured();
        break;
      }
    }

    return runtime;
  }

  // ---------------------------------------------------------------------------
  // Customer-facing endpoints
  // ---------------------------------------------------------------------------

  async listMethods() {
    const settings = await this.getSettings();
    const runtimes: ProviderRuntime[] = [];
    for (const provider of PROVIDER_KEYS) {
      runtimes.push(await this.resolveProvider(provider));
    }

    return {
      primaryProvider: settings.primaryProvider,
      testMode: settings.testMode,
      methods: runtimes.map((runtime) => ({
        provider: runtime.provider,
        label: runtime.label,
        enabled: runtime.enabled,
        mode: runtime.mode,
        primary: runtime.provider === settings.primaryProvider,
        configured: runtime.configured,
        // Pochi instructions are customer-facing payment instructions; Equity
        // only advertises configured presence, never an invented paybill.
        instructions:
          runtime.provider === 'POCHI' && runtime.enabled
            ? {
                businessNumber: POCHI_BUSINESS_NUMBER,
                text: settings.pochiInstructions ?? null,
              }
            : undefined,
        equityConfigured:
          runtime.provider === 'EQUITY' ? runtime.configured : undefined,
      })),
    };
  }

  async createOrder(userId: string, packageId: string) {
    const pkg = await this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.active) {
      throw new NotFoundException('Package not found');
    }
    const settings = await this.getSettings();
    const reference = `KLX-${randomBytes(10).toString('hex').toUpperCase()}`;

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        packageId,
        provider: settings.primaryProvider as never,
        providerRef: reference,
        reference,
        mode: settings.testMode ? 'TEST' : 'LIVE',
        amountKes: pkg.priceKes,
        currency: pkg.currency ?? 'KES',
        status: 'PENDING',
      },
    });

    return {
      paymentId: payment.id,
      reference: payment.reference,
      amountKes: Number(payment.amountKes),
      currency: payment.currency,
      status: payment.status,
      primaryProvider: settings.primaryProvider,
    };
  }

  private async loadOwnPayment(userId: string, paymentId: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.userId !== userId) {
      throw new ForbiddenException('Payment belongs to another user');
    }
    return payment;
  }

  private async loadOwnPendingPayment(userId: string, paymentId: string) {
    const payment = await this.loadOwnPayment(userId, paymentId);
    if (payment.status !== 'PENDING') {
      throw new BadRequestException(`Payment is already ${payment.status}`);
    }
    return payment;
  }

  /** Shared dispatch used by paystack/initiate, paypal/create-order and pochi orders. */
  private async dispatchToProvider(
    userId: string,
    paymentId: string,
    providerKey: PaymentProviderKey,
  ) {
    const payment = await this.loadOwnPendingPayment(userId, paymentId);
    const runtime = await this.resolveProvider(providerKey);
    if (!runtime.enabled) {
      throw new BadRequestException(`${runtime.label} is not enabled`);
    }
    if (!runtime.configured) {
      throw new BadRequestException(`${runtime.label} is not configured`);
    }
    if (runtime.mode === 'LIVE' && runtime.paypal && !runtime.paypal.liveReady()) {
      throw new BadRequestException('PayPal live mode requires credentials and successful testing');
    }

    const pkg = payment.packageId
      ? await this.prisma.subscriptionPackage.findUnique({ where: { id: payment.packageId } })
      : null;
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    const ctx = {
      paymentId: payment.id,
      reference: payment.reference,
      amountKes: Number(payment.amountKes),
      currency: payment.currency,
      email: user?.email ?? null,
      packageName: pkg?.name ?? null,
      callbackUrl: getEnv().API_BASE_URL
        ? `${getEnv().API_BASE_URL}/api/v1/payments/paystack/callback`
        : null,
    };

    let created;
    if (runtime.paystack) {
      created = await runtime.paystack.createPayment(ctx);
    } else if (runtime.paypal) {
      created = await runtime.paypal.createPayment(ctx);
    } else if (runtime.pochi) {
      created = await runtime.pochi.createPayment(ctx);
    } else if (runtime.equity) {
      created = await runtime.equity.createPayment(ctx);
    } else {
      throw new BadRequestException('Provider not available');
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        provider: providerKey as never,
        providerRef: created.providerRef,
        mode: runtime.mode,
      },
    });

    return {
      paymentId: payment.id,
      reference: payment.reference,
      provider: providerKey,
      authorizationUrl: created.authorizationUrl,
      instructions: created.instructions,
      amountKes: Number(payment.amountKes),
      currency: payment.currency,
      status: 'PENDING' as const,
    };
  }

  async paystackInitiate(userId: string, paymentId: string) {
    return this.dispatchToProvider(userId, paymentId, 'PAYSTACK');
  }

  async paypalCreateOrder(userId: string, paymentId: string) {
    return this.dispatchToProvider(userId, paymentId, 'PAYPAL');
  }

  async paypalCapture(userId: string, paymentId: string) {
    const payment = await this.loadOwnPendingPayment(userId, paymentId);
    const runtime = await this.resolveProvider('PAYPAL');
    if (!runtime.paypal) {
      throw new BadRequestException('PayPal is not available');
    }
    const verification = await runtime.paypal.capturePayment(payment.providerRef);
    return this.applyVerifiedOutcome(payment.id, verification, 'PAYPAL_CAPTURE');
  }

  /**
   * Frontend polling path — still a full independent server-side verification.
   * A browser success message is never trusted as proof of payment.
   */
  async paystackVerify(userId: string, paymentId: string) {
    const payment = await this.loadOwnPayment(userId, paymentId);
    // Already-processed payments are a strict no-op: verification never
    // re-runs and activation can never happen twice.
    if (payment.status !== 'PENDING') {
      return {
        paymentId: payment.id,
        reference: payment.reference,
        status: payment.status,
        activated: payment.status === 'CONFIRMED',
      };
    }
    const runtime = await this.resolveProvider('PAYSTACK');
    if (!runtime.paystack) {
      throw new BadRequestException('Paystack is not available');
    }
    const verification = await runtime.paystack.verifyPayment(payment.providerRef);
    return this.applyVerifiedOutcome(payment.id, verification, 'PAYSTACK_VERIFY');
  }

  async paystackWebhook(rawBody: string, signature?: string) {
    const runtime = await this.resolveProvider('PAYSTACK');
    if (!runtime.paystack) {
      throw new BadRequestException('Paystack is not available');
    }
    if (!runtime.paystack.verifyWebhookSignature(rawBody, signature ?? '')) {
      throw new BadRequestException('Invalid Paystack webhook signature');
    }

    let event: { event?: string; data?: Record<string, unknown> };
    try {
      event = JSON.parse(rawBody) as { event?: string; data?: Record<string, unknown> };
    } catch {
      return { received: true };
    }
    if (event.event !== 'charge.success' || !event.data) {
      return { received: true };
    }

    const reference = String(event.data.reference ?? '');
    if (!reference) {
      return { received: true };
    }
    const payment = await this.prisma.payment.findFirst({
      where: { OR: [{ providerRef: reference }, { reference }] },
    });
    if (!payment) {
      this.logger.warn(`Paystack webhook: no payment for reference ${reference}`);
      return { received: true };
    }
    if (payment.status !== 'PENDING') {
      return { received: true };
    }

    // Independent provider verification — the webhook payload alone is not proof.
    const verification = await runtime.paystack.verifyPayment(payment.providerRef);
    return this.applyVerifiedOutcome(payment.id, verification, 'PAYSTACK_WEBHOOK');
  }

  async paypalWebhook(rawBody: string, headers: Record<string, string | string[] | undefined>) {
    const runtime = await this.resolveProvider('PAYPAL');
    if (!runtime.paypal) {
      throw new BadRequestException('PayPal is not available');
    }
    const authentic = await runtime.paypal.verifyWebhook(headers, rawBody);
    if (!authentic) {
      throw new BadRequestException('Invalid PayPal webhook signature');
    }

    let event: {
      event_type?: string;
      resource?: { id?: string; supplementary_data?: { related_ids?: { order_id?: string } } };
    };
    try {
      event = JSON.parse(rawBody) as typeof event;
    } catch {
      return { received: true };
    }
    if (event.event_type !== 'PAYMENT.CAPTURE.COMPLETED') {
      return { received: true };
    }

    const orderId =
      event.resource?.supplementary_data?.related_ids?.order_id ?? event.resource?.id ?? '';
    if (!orderId) {
      return { received: true };
    }
    const payment = await this.prisma.payment.findUnique({ where: { providerRef: orderId } });
    if (!payment || payment.status !== 'PENDING') {
      return { received: true };
    }

    const verification = await runtime.paypal.verifyPayment(payment.providerRef);
    return this.applyVerifiedOutcome(payment.id, verification, 'PAYPAL_WEBHOOK');
  }

  // ---------------------------------------------------------------------------
  // Pochi la Biashara — manual submission stays PENDING until admin review
  // ---------------------------------------------------------------------------

  async pochiSubmit(
    userId: string,
    input: { paymentId: string; customerSubmittedRef: string; screenshot?: { buffer: Buffer } | null },
  ) {
    const payment = await this.loadOwnPendingPayment(userId, input.paymentId);

    let screenshotKey: string | undefined;
    if (input.screenshot?.buffer?.length) {
      validateScreenshotBuffer(input.screenshot.buffer);
      screenshotKey = `private/payments/${payment.id}/${Date.now()}-screenshot`;
      await writeDocument(input.screenshot.buffer, screenshotKey);
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        provider: 'POCHI' as never,
        customerSubmittedRef: input.customerSubmittedRef,
        ...(screenshotKey ? { screenshotKey } : {}),
      },
    });

    await this.audit.log({
      actorUserId: userId,
      actorRole: 'CUSTOMER',
      action: 'payments.pochi_submitted',
      entityType: 'payment',
      entityId: payment.id,
      detailJson: JSON.stringify({
        paymentId: payment.id,
        reference: payment.reference,
        submittedRef: input.customerSubmittedRef,
        screenshot: Boolean(screenshotKey),
      }),
    });

    // Status intentionally stays PENDING — a customer reference never activates.
    return {
      paymentId: payment.id,
      reference: payment.reference,
      status: 'PENDING' as const,
      message:
        'Your transaction reference was recorded and is awaiting administrator verification.',
    };
  }

  // ---------------------------------------------------------------------------
  // Outcome application (verification → activation)
  // ---------------------------------------------------------------------------

  private async applyVerifiedOutcome(
    paymentId: string,
    verification: ProviderVerifyResult,
    source: ActivationSource,
  ) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (verification.status === 'CONFIRMED') {
      const outcome = await this.activation.activateFromVerifiedPayment(payment.id, {
        verifiedAmountKes: verification.amount ?? Number(payment.amountKes),
        verifiedCurrency: verification.currency ?? payment.currency,
        source,
      });
      const stillConfirmed =
        outcome.activated ||
        outcome.reason === 'already_processed' ||
        outcome.reason === 'confirmed_without_package';
      return {
        paymentId: payment.id,
        reference: payment.reference,
        status: stillConfirmed ? ('CONFIRMED' as const) : ('FAILED' as const),
        activated: outcome.activated,
        reason: outcome.reason,
      };
    }

    if (verification.status === 'PENDING') {
      return { paymentId: payment.id, reference: payment.reference, status: 'PENDING' as const };
    }

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: verification.status as never,
        failureReason:
          verification.status === 'FAILED'
            ? 'provider reported a failed transaction'
            : `provider reported status ${verification.status}`,
        ...(verification.receiptUrl ? { receiptUrl: verification.receiptUrl } : {}),
      },
    });
    return { paymentId: payment.id, reference: payment.reference, status: verification.status };
  }

  // ---------------------------------------------------------------------------
  // Subscription lookup and customer history
  // ---------------------------------------------------------------------------

  async getCurrentSubscription(userId: string) {
    const now = new Date();
    return this.prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE', expiresAt: { gt: now } },
      include: { package: true },
      orderBy: { expiresAt: 'desc' },
    });
  }

  async getPaymentHistory(userId: string, page: number, limit: number) {
    const skip = (page - 1) * limit;
    const [total, payments] = await Promise.all([
      this.prisma.payment.count({ where: { userId } }),
      this.prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          reference: true,
          provider: true,
          amountKes: true,
          currency: true,
          status: true,
          createdAt: true,
          confirmedAt: true,
        },
      }),
    ]);
    return {
      data: payments,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }

  // ---------------------------------------------------------------------------
  // Super Admin — settings, credentials, transactions, review, refunds
  // ---------------------------------------------------------------------------

  async adminGetSettings() {
    const settings = await this.getSettings();
    const methods = await this.listMethods();
    // Masked shape: provider enabled/mode/configured booleans only. No
    // credentialsEncrypted value or secret is ever serialized here.
    return {
      primaryProvider: methods.primaryProvider,
      testMode: methods.testMode,
      pochiInstructions: settings.pochiInstructions,
      equityPaybillConfigured: Boolean(settings.equityPaybill),
      providers: methods.methods.map((method) => ({
        provider: method.provider,
        label: method.label,
        enabled: method.enabled,
        mode: method.mode,
        configured: method.configured,
        primary: method.primary,
      })),
    };
  }

  async adminUpdateSettings(actorUserId: string, input: AdminSettingsUpdate) {
    const settings = await this.getSettings();
    const primary = input.primaryProvider !== undefined
      ? assertSinglePrimary(Array.isArray(input.primaryProvider)
          ? input.primaryProvider
          : [input.primaryProvider])
      : settings.primaryProvider;

    const providerUpdates = input.providers ?? [];
    const requested: Record<string, { enabled: boolean; mode: string }> = {};
    for (const update of providerUpdates) {
      if (!(PROVIDER_KEYS as string[]).includes(update.provider)) {
        throw new BadRequestException(`Unknown payment provider "${update.provider}"`);
      }
      if (update.mode && update.mode !== 'TEST' && update.mode !== 'LIVE') {
        throw new BadRequestException(`Invalid provider mode "${update.mode}"`);
      }
      requested[update.provider] = {
        enabled: update.enabled,
        mode: update.mode ?? 'TEST',
      };
    }

    // Live mode may only be selected where stored live credentials exist.
    for (const [provider, update] of Object.entries(requested)) {
      if (update.mode !== 'LIVE') continue;
      const credentials = await this.decryptCredentials(provider as PaymentProviderKey);
      const env = getEnv();
      const liveReady = provider === 'PAYSTACK'
        ? Boolean(credentials.liveSecretKey ?? env.PAYSTACK_LIVE_SECRET_KEY)
        : provider === 'PAYPAL'
          ? Boolean(credentials.clientId ?? env.PAYPAL_CLIENT_ID) &&
            Boolean(credentials.clientSecret ?? env.PAYPAL_CLIENT_SECRET)
          : true;
      if (!liveReady) {
        throw new BadRequestException(`Live credentials are required before enabling live mode for ${provider}`);
      }
    }

    const targetEnabled: Record<string, boolean> = {};
    for (const provider of PROVIDER_KEYS) {
      const config = await this.getProviderConfig(provider);
      targetEnabled[provider] = provider in requested
        ? requested[provider].enabled
        : config.enabled;
    }

    // Exactly-one-primary invariant: the primary must be an enabled provider.
    if (!targetEnabled[primary]) {
      throw new BadRequestException('The primary payment provider must be enabled');
    }

    await this.prisma.paymentSettings.update({
      where: { singleton: 'default' },
      data: {
        primaryProvider: primary,
        ...(input.testMode !== undefined ? { testMode: input.testMode } : {}),
        ...(input.pochiInstructions !== undefined
          ? { pochiInstructions: input.pochiInstructions }
          : {}),
        ...(input.equityPaybill !== undefined ? { equityPaybill: input.equityPaybill } : {}),
      },
    });

    for (const [provider, update] of Object.entries(requested)) {
      const config = await this.getProviderConfig(provider as PaymentProviderKey);
      await this.prisma.paymentProviderConfig.update({
        where: { provider: config.provider },
        data: {
          enabled: update.enabled,
          mode: update.mode,
        },
      });
    }

    await this.audit.log({
      actorUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'payments.settings_updated',
      entityType: 'payment_settings',
      entityId: 'default',
      detailJson: JSON.stringify({ primary, testMode: input.testMode, providers: requested }),
    });

    return this.adminGetSettings();
  }

  /** Write-only credential upsert — the response carries booleans only. */
  async adminUpsertCredentials(
    actorUserId: string,
    provider: PaymentProviderKey,
    credentials: StoredCredentials,
  ) {
    if (!(PROVIDER_KEYS as string[]).includes(provider)) {
      throw new BadRequestException(`Unknown payment provider "${provider}"`);
    }
    const config = await this.getProviderConfig(provider);
    const merged = { ...credentials };
    const encrypted = encryptSecret(JSON.stringify(merged));
    const hasLive = Boolean(
      merged.liveSecretKey ?? merged.clientId ?? merged.clientSecret,
    );
    await this.prisma.paymentProviderConfig.update({
      where: { provider: config.provider },
      data: {
        credentialsEncrypted: encrypted,
        updatedBy: actorUserId,
        ...(hasLive ? { liveConfiguredAt: new Date() } : {}),
      },
    });

    await this.audit.log({
      actorUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'payments.credentials_updated',
      entityType: 'payment_provider_config',
      entityId: config.provider,
      // Credential values are never written into the audit trail.
      detailJson: JSON.stringify({
        provider,
        fields: Object.keys(credentials).filter(
          (field) => (credentials as Record<string, unknown>)[field],
        ),
        liveConfigured: hasLive,
      }),
    });

    const runtime = await this.resolveProvider(provider);
    return { provider, configured: runtime.configured, liveConfigured: hasLive };
  }

  async adminListTransactions(filters: TransactionFilters) {
    const skip = (filters.page - 1) * filters.limit;
    const where: Record<string, unknown> = {};
    if (filters.provider) where.provider = filters.provider;
    if (filters.status) where.status = filters.status;
    if (filters.userId) where.userId = filters.userId;
    if (filters.from || filters.to) {
      where.createdAt = {
        ...(filters.from ? { gte: new Date(filters.from) } : {}),
        ...(filters.to ? { lte: new Date(filters.to) } : {}),
      };
    }

    const [total, payments] = await Promise.all([
      this.prisma.payment.count({ where }),
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: filters.limit,
        select: {
          id: true,
          reference: true,
          provider: true,
          providerRef: true,
          mode: true,
          amountKes: true,
          currency: true,
          status: true,
          verifiedAmountKes: true,
          verifiedCurrency: true,
          customerSubmittedRef: true,
          refundStatus: true,
          refundedAt: true,
          reviewedBy: true,
          reviewedAt: true,
          reviewNote: true,
          failureReason: true,
          userId: true,
          packageId: true,
          subscriptionId: true,
          createdAt: true,
          confirmedAt: true,
        },
      }),
    ]);

    return {
      data: payments,
      meta: {
        total,
        page: filters.page,
        limit: filters.limit,
        pages: Math.ceil(total / filters.limit),
      },
    };
  }

  async adminListFailures() {
    const payments = await this.prisma.payment.findMany({
      where: { status: { in: ['FAILED', 'EXPIRED'] } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        reference: true,
        provider: true,
        status: true,
        amountKes: true,
        currency: true,
        failureReason: true,
        userId: true,
        createdAt: true,
      },
    });
    return { data: payments };
  }

  async adminReportsSummary() {
    const grouped = await this.prisma.payment.groupBy({
      by: ['provider', 'status'],
      _count: { _all: true },
      _sum: { amountKes: true },
    });
    const totals = await Promise.all([
      this.prisma.payment.count(),
      this.prisma.payment.count({ where: { status: 'CONFIRMED' } }),
      this.prisma.payment.count({ where: { status: 'PENDING' } }),
      this.prisma.payment.count({ where: { status: 'FAILED' } }),
      this.prisma.payment.count({ where: { status: 'REFUNDED' } }),
    ]);
    return {
      totals: {
        all: totals[0],
        confirmed: totals[1],
        pending: totals[2],
        failed: totals[3],
        refunded: totals[4],
      },
      byProviderStatus: grouped,
    };
  }

  async adminApproveManualPayment(
    actorUserId: string,
    paymentId: string,
    note?: string,
  ) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.provider !== 'POCHI' && payment.provider !== 'MANUAL' && payment.provider !== 'EQUITY') {
      throw new BadRequestException('Only manual payments can be approved by an administrator');
    }
    if (payment.status !== 'PENDING') {
      throw new BadRequestException(`Payment is already ${payment.status}`);
    }

    // Admin approval still routes through ActivationService so the same
    // idempotency claim and amount/currency checks apply.
    const outcome = await this.activation.activateFromVerifiedPayment(payment.id, {
      verifiedAmountKes: Number(payment.amountKes),
      verifiedCurrency: payment.currency,
      source: 'ADMIN_APPROVE',
      actorUserId,
      actorRole: 'SUPER_ADMIN',
    });

    const now = new Date();
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        reviewedBy: actorUserId,
        reviewedAt: now,
        reviewNote: note ?? 'approved after manual verification',
      },
    });

    return { paymentId: payment.id, status: 'CONFIRMED', activated: outcome.activated };
  }

  async adminRejectManualPayment(
    actorUserId: string,
    paymentId: string,
    reason: string,
  ) {
    await this.activation.rejectPayment(paymentId, {
      actorUserId,
      actorRole: 'SUPER_ADMIN',
      reason,
    });
    return { paymentId, status: 'FAILED', activated: false };
  }

  async adminRefundPayment(actorUserId: string, paymentId: string, amount?: number) {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    if (payment.status !== 'CONFIRMED' && payment.status !== 'REFUNDED') {
      throw new BadRequestException('Only confirmed payments can be refunded');
    }

    const runtime = await this.resolveProvider(payment.provider as PaymentProviderKey);
    let refundStatus: string;
    if (runtime.paystack) {
      refundStatus = (await runtime.paystack.refund(payment.providerRef, amount)).refundStatus;
    } else if (runtime.paypal) {
      refundStatus = (await runtime.paypal.refund(payment.providerRef, amount)).refundStatus;
    } else {
      refundStatus = 'MANUAL_PENDING';
    }

    const now = new Date();
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        refundStatus,
        refundedAt: now,
        ...(refundStatus === 'processed' || refundStatus === 'COMPLETED'
          ? { status: 'REFUNDED' as never }
          : {}),
      },
    });

    await this.audit.log({
      actorUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'payments.refund_requested',
      entityType: 'payment',
      entityId: payment.id,
      detailJson: JSON.stringify({
        paymentId: payment.id,
        provider: payment.provider,
        refundStatus,
        amount: amount ?? Number(payment.amountKes),
      }),
    });

    return { paymentId: payment.id, refundStatus };
  }

  async adminUpdatePackage(
    actorUserId: string,
    packageId: string,
    input: {
      priceKes?: number;
      currency?: string;
      listingDurationDays?: number;
      active?: boolean;
    },
  ) {
    const data: Record<string, unknown> = {};
    if (input.priceKes !== undefined) data.priceKes = input.priceKes;
    if (input.currency !== undefined) data.currency = input.currency;
    if (input.listingDurationDays !== undefined) {
      if (input.listingDurationDays <= 0) {
        throw new BadRequestException('listingDurationDays must be positive');
      }
      data.listingDurationDays = input.listingDurationDays;
    }
    if (input.active !== undefined) data.active = input.active;

    const pkg = await this.prisma.subscriptionPackage.update({ where: { id: packageId }, data });
    await this.audit.log({
      actorUserId,
      actorRole: 'SUPER_ADMIN',
      action: 'payments.package_updated',
      entityType: 'subscription_package',
      entityId: packageId,
      detailJson: JSON.stringify({ packageId, changes: data }),
    });
    return {
      id: pkg.id,
      name: pkg.name,
      priceKes: pkg.priceKes,
      currency: pkg.currency,
      listingDurationDays: pkg.listingDurationDays,
      active: pkg.active,
    };
  }
}
