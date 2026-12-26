import { BadRequestException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import type {
  PaymentProviderContract,
  PaymentProviderKey,
  ProviderCreateResult,
  ProviderOrderContext,
  ProviderPaymentStatus,
  ProviderRefundResult,
  ProviderVerifyResult,
} from './payment-provider.interface';

export interface PaystackProviderOptions {
  /** Test-mode secret key (sk_test_…). */
  secretKey?: string | null;
  /** Live-mode secret key (sk_live_…); required before LIVE mode works. */
  liveSecretKey?: string | null;
  baseUrl: string;
  mode: 'TEST' | 'LIVE';
  /** Shared secret used to authenticate Paystack webhook deliveries. */
  webhookSecret?: string | null;
}

interface PaystackEnvelope<T> {
  status: boolean;
  message?: string;
  data?: T;
}

async function paystackFetch<T>(
  url: string,
  secret: string,
  init?: RequestInit,
): Promise<PaystackEnvelope<T>> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = (await res.json().catch(() => null)) as PaystackEnvelope<T> | null;
  if (!res.ok || !body) {
    throw new BadRequestException(
      `Paystack request failed (${res.status}): ${body?.message ?? 'no response body'}`,
    );
  }
  return body;
}

/**
 * Paystack — primary provider.
 *
 * Test mode authenticates with sk_test_* keys against https://api.paystack.co;
 * live mode only becomes usable once stored live credentials exist. Webhook
 * deliveries are authenticated with an HMAC-SHA512 signature computed over the
 * raw request body using the provider secret key.
 */
export class PaystackProvider implements PaymentProviderContract {
  readonly key: PaymentProviderKey = 'PAYSTACK';
  readonly label = 'Paystack';

  constructor(private readonly opts: PaystackProviderOptions) {}

  private secret(): string {
    const secret =
      this.opts.mode === 'LIVE' ? this.opts.liveSecretKey : this.opts.secretKey;
    if (!secret) {
      throw new BadRequestException('Paystack is not configured for the selected mode');
    }
    return secret;
  }

  isConfigured(): boolean {
    if (this.opts.mode === 'LIVE') {
      return Boolean(this.opts.liveSecretKey);
    }
    return Boolean(this.opts.secretKey);
  }

  async createPayment(ctx: ProviderOrderContext): Promise<ProviderCreateResult> {
    const secret = this.secret();
    const envelope = await paystackFetch<{ reference: string; authorization_url?: string }>(
      `${this.opts.baseUrl}/transaction/initialize`,
      secret,
      {
        method: 'POST',
        body: JSON.stringify({
          reference: ctx.reference,
          amount: Math.round(ctx.amountKes * 100), // Paystack expects the subunit (kobo/cents).
          currency: ctx.currency,
          email: ctx.email ?? 'payments@kejalens.co.ke',
          callback_url: ctx.callbackUrl ?? undefined,
          metadata: { paymentId: ctx.paymentId, packageName: ctx.packageName ?? undefined },
        }),
      },
    );
    const data = envelope.data;
    if (!data?.reference) {
      throw new BadRequestException('Paystack did not return a transaction reference');
    }
    return {
      providerRef: data.reference,
      authorizationUrl: data.authorization_url,
      amount: ctx.amountKes,
      currency: ctx.currency,
    };
  }

  async verifyPayment(providerRef: string): Promise<ProviderVerifyResult> {
    const secret = this.secret();
    const envelope = await paystackFetch<{
      status: string;
      amount: number;
      currency: string;
      reference: string;
      receipt_number?: string;
    }>(`${this.opts.baseUrl}/transaction/verify/${encodeURIComponent(providerRef)}`, secret);

    const data = envelope.data;
    if (!data) {
      return { status: 'FAILED', raw: envelope };
    }

    let status: ProviderPaymentStatus;
    switch (data.status) {
      case 'success':
        status = 'CONFIRMED';
        break;
      case 'failed':
        status = 'FAILED';
        break;
      case 'expired':
      case 'abandoned':
        status = 'EXPIRED';
        break;
      case 'reversed':
        status = 'REFUNDED';
        break;
      default:
        status = 'PENDING';
    }

    return {
      status,
      amount: typeof data.amount === 'number' ? data.amount / 100 : undefined,
      currency: data.currency,
      receiptUrl: data.receipt_number
        ? `${this.opts.baseUrl}/transaction/verify/${encodeURIComponent(providerRef)}`
        : undefined,
      raw: envelope,
    };
  }

  async refund(providerRef: string, amount?: number): Promise<ProviderRefundResult> {
    const secret = this.secret();
    const envelope = await paystackFetch<{ status?: string; refund_reference?: string }>(
      `${this.opts.baseUrl}/refund`,
      secret,
      {
        method: 'POST',
        body: JSON.stringify({
          transaction: providerRef,
          ...(amount ? { amount: Math.round(amount * 100) } : {}),
        }),
      },
    );
    return {
      refundStatus: envelope.data?.status ?? 'pending',
      refundRef: envelope.data?.refund_reference,
    };
  }

  /** HMAC-SHA512 webhook signature check over the raw request body. */
  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const secret = this.opts.webhookSecret || this.opts.secretKey || this.opts.liveSecretKey;
    if (!secret || !signature) {
      return false;
    }
    const expected = createHmac('sha512', secret).update(rawBody, 'utf8').digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
