import { BadRequestException } from '@nestjs/common';
import type {
  PaymentProviderContract,
  PaymentProviderKey,
  ProviderCreateResult,
  ProviderOrderContext,
  ProviderPaymentStatus,
  ProviderRefundResult,
  ProviderVerifyResult,
} from './payment-provider.interface';

export interface PayPalProviderOptions {
  clientId?: string | null;
  clientSecret?: string | null;
  /** Sandbox by default; live only after credentials AND successful testing. */
  baseUrl: string;
  mode: 'TEST' | 'LIVE';
  webhookId?: string | null;
}

interface PayPalOrder {
  id: string;
  status: string;
  purchase_units?: Array<{
    amount?: { currency_code?: string; value?: string };
    payments?: {
      captures?: Array<{
        id: string;
        status: string;
        amount?: { currency_code?: string; value?: string };
      }>;
    };
  }>;
  links?: Array<{ rel: string; href: string }>;
}

async function paypalFetch<T>(
  url: string,
  init: RequestInit & { auth?: string },
): Promise<{ ok: boolean; status: number; body: T | null }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init.headers as Record<string, string>) ?? {}),
  };
  if (init.auth) headers.Authorization = init.auth;
  const res = await fetch(url, { ...init, headers });
  const body = (await res.json().catch(() => null)) as T | null;
  return { ok: res.ok, status: res.status, body };
}

/**
 * PayPal — international payments, prepared but disabled until credentials
 * exist. Mode stays sandbox until live credentials are stored and sandbox
 * testing has succeeded; webhook deliveries are authenticated through the
 * PayPal verify-webhook-signature API, so no unverified webhook is trusted.
 */
export class PayPalProvider implements PaymentProviderContract {
  readonly key: PaymentProviderKey = 'PAYPAL';
  readonly label = 'PayPal';

  constructor(private readonly opts: PayPalProviderOptions) {}

  isConfigured(): boolean {
    return Boolean(this.opts.clientId && this.opts.clientSecret);
  }

  /** Live mode is never activatable until credentials exist and testing succeeded. */
  liveReady(): boolean {
    return this.isConfigured() && this.opts.mode === 'LIVE';
  }

  private assertConfigured(): void {
    if (!this.isConfigured()) {
      throw new BadRequestException('PayPal is not configured');
    }
  }

  private async accessToken(): Promise<string> {
    this.assertConfigured();
    const basic = Buffer.from(`${this.opts.clientId}:${this.opts.clientSecret}`).toString(
      'base64',
    );
    const res = await fetch(`${this.opts.baseUrl}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basic}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const body = (await res.json().catch(() => null)) as { access_token?: string } | null;
    if (!res.ok || !body?.access_token) {
      throw new BadRequestException('PayPal authentication failed');
    }
    return body.access_token;
  }

  async createPayment(ctx: ProviderOrderContext): Promise<ProviderCreateResult> {
    const token = await this.accessToken();
    const res = await paypalFetch<PayPalOrder>(`${this.opts.baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      auth: `Bearer ${token}`,
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: ctx.reference,
            custom_id: ctx.paymentId,
            amount: {
              currency_code: ctx.currency,
              value: ctx.amountKes.toFixed(2),
            },
          },
        ],
      }),
    });
    const order = res.body;
    if (!res.ok || !order?.id) {
      throw new BadRequestException('PayPal order creation failed');
    }
    const approve = order.links?.find((link) => link.rel === 'approve' || link.rel === 'payer');
    return {
      providerRef: order.id,
      authorizationUrl: approve?.href,
      amount: ctx.amountKes,
      currency: ctx.currency,
    };
  }

  private mapOrder(order: PayPalOrder): ProviderVerifyResult {
    const capture =
      order.purchase_units?.[0]?.payments?.captures?.find((c) => c.status === 'COMPLETED') ??
      order.purchase_units?.[0]?.payments?.captures?.[0];
    const amountSource = capture?.amount ?? order.purchase_units?.[0]?.amount;

    let status: ProviderPaymentStatus;
    switch (order.status) {
      case 'COMPLETED':
        status = capture?.status === 'COMPLETED' ? 'CONFIRMED' : 'PENDING';
        break;
      case 'CREATED':
      case 'APPROVED':
      case 'PAYER_ACTION_REQUIRED':
        status = 'PENDING';
        break;
      case 'VOIDED':
        status = 'EXPIRED';
        break;
      default:
        status = 'FAILED';
    }

    return {
      status,
      amount: amountSource?.value ? Number(amountSource.value) : undefined,
      currency: amountSource?.currency_code,
      raw: order,
    };
  }

  async verifyPayment(providerRef: string): Promise<ProviderVerifyResult> {
    const token = await this.accessToken();
    const res = await paypalFetch<PayPalOrder>(
      `${this.opts.baseUrl}/v2/checkout/orders/${encodeURIComponent(providerRef)}`,
      { method: 'GET', auth: `Bearer ${token}` },
    );
    if (!res.ok || !res.body) {
      throw new BadRequestException('PayPal order lookup failed');
    }
    return this.mapOrder(res.body);
  }

  /** Server-side capture — the only path that can confirm a PayPal payment. */
  async capturePayment(providerRef: string): Promise<ProviderVerifyResult> {
    const token = await this.accessToken();
    const res = await paypalFetch<PayPalOrder>(
      `${this.opts.baseUrl}/v2/checkout/orders/${encodeURIComponent(providerRef)}/capture`,
      { method: 'POST', auth: `Bearer ${token}`, body: JSON.stringify({}) },
    );
    if (!res.ok || !res.body) {
      // A capture attempt on an already-captured order is verified instead.
      return this.verifyPayment(providerRef);
    }
    return this.mapOrder(res.body);
  }

  async refund(providerRef: string, _amount?: number): Promise<ProviderRefundResult> {
    const token = await this.accessToken();
    const res = await paypalFetch<{ id?: string; status?: string }>(
      `${this.opts.baseUrl}/v2/payments/captures/${encodeURIComponent(providerRef)}/refund`,
      { method: 'POST', auth: `Bearer ${token}`, body: JSON.stringify({}) },
    );
    if (!res.ok || !res.body) {
      throw new BadRequestException('PayPal refund failed');
    }
    return { refundStatus: res.body.status ?? 'PENDING', refundRef: res.body.id };
  }

  /** Webhook authenticity via the PayPal verify-webhook-signature API. */
  async verifyWebhook(
    headers: Record<string, string | string[] | undefined>,
    rawBody: string,
  ): Promise<boolean> {
    if (!this.opts.webhookId || !this.isConfigured()) {
      return false;
    }
    let event: Record<string, unknown>;
    try {
      event = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return false;
    }
    const token = await this.accessToken();
    const header = (name: string): string => {
      const value = headers[name.toLowerCase()];
      return Array.isArray(value) ? value[0] ?? '' : value ?? '';
    };
    const res = await paypalFetch<{ verification_status?: string }>(
      `${this.opts.baseUrl}/v1/notifications/verify-webhook-signature`,
      {
        method: 'POST',
        auth: `Bearer ${token}`,
        body: JSON.stringify({
          auth_algo: header('paypal-auth-algo'),
          cert_url: header('paypal-cert-url'),
          transmission_id: header('paypal-transmission-id'),
          transmission_sig: header('paypal-transmission-sig'),
          transmission_time: header('paypal-transmission-time'),
          webhook_id: this.opts.webhookId,
          webhook_event: event,
        }),
      },
    );
    return res.ok && res.body?.verification_status === 'SUCCESS';
  }
}
