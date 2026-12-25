import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import Stripe from 'stripe';
import { PrismaService } from '../database/prisma.service';
import { getEnv } from '../config/env';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  private getStripe(): Stripe {
    const { STRIPE_SECRET_KEY } = getEnv();
    if (!STRIPE_SECRET_KEY) {
      throw new BadRequestException('Stripe is not configured');
    }
    return new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2025-05-28.basil' });
  }

  private async getMpesaToken(): Promise<string> {
    const { MPESA_CONSUMER_KEY, MPESA_CONSUMER_SECRET } = getEnv();
    if (!MPESA_CONSUMER_KEY || !MPESA_CONSUMER_SECRET) {
      throw new BadRequestException('M-Pesa is not configured');
    }
    const credentials = Buffer.from(`${MPESA_CONSUMER_KEY}:${MPESA_CONSUMER_SECRET}`).toString(
      'base64',
    );
    const res = await fetch(
      'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      {
        method: 'GET',
        headers: { Authorization: `Basic ${credentials}` },
      },
    );
    if (!res.ok) {
      throw new BadRequestException('Failed to get M-Pesa OAuth token');
    }
    const data = (await res.json()) as { access_token: string };
    return data.access_token;
  }

  private buildMpesaPassword(shortcode: string, passkey: string): { password: string; timestamp: string } {
    const timestamp = new Date()
      .toISOString()
      .replace(/[-:T.Z]/g, '')
      .slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
    return { password, timestamp };
  }

  // ---------------------------------------------------------------------------
  // Task 13.1 — POST /payments/mpesa/initiate
  // ---------------------------------------------------------------------------

  async mpesaInitiate(userId: string, packageId: string, phoneNumber: string) {
    const env = getEnv();

    const pkg = await this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.active) {
      throw new NotFoundException('Package not found');
    }

    const amount = Math.ceil(Number(pkg.priceKes));
    const token = await this.getMpesaToken();
    const { password, timestamp } = this.buildMpesaPassword(env.MPESA_SHORTCODE, env.MPESA_PASSKEY);
    const callbackUrl = `${env.API_BASE_URL}/api/v1/payments/mpesa/callback`;

    const stkRes = await fetch(
      'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          BusinessShortCode: env.MPESA_SHORTCODE,
          Password: password,
          Timestamp: timestamp,
          TransactionType: 'CustomerPayBillOnline',
          Amount: amount,
          PartyA: phoneNumber,
          PartyB: env.MPESA_SHORTCODE,
          PhoneNumber: phoneNumber,
          CallBackURL: callbackUrl,
          AccountReference: 'KejaLens',
          TransactionDesc: 'Subscription',
        }),
      },
    );

    if (!stkRes.ok) {
      const errText = await stkRes.text();
      this.logger.error(`M-Pesa STK push failed: ${errText}`);
      throw new BadRequestException('M-Pesa STK push failed');
    }

    const stkData = (await stkRes.json()) as {
      ResponseCode: string;
      CheckoutRequestID: string;
      CustomerMessage?: string;
    };

    if (stkData.ResponseCode !== '0') {
      throw new BadRequestException('M-Pesa STK push rejected');
    }

    const payment = await this.prisma.payment.create({
      data: {
        userId,
        packageId,
        provider: 'MPESA',
        amount: pkg.priceKes,
        currency: 'KES',
        status: 'PENDING',
        providerRef: stkData.CheckoutRequestID,
      },
    });

    return {
      paymentId: payment.id,
      checkoutRequestId: stkData.CheckoutRequestID,
      message: 'STK push sent to your phone',
    };
  }

  // ---------------------------------------------------------------------------
  // Task 13.2 — POST /payments/mpesa/callback (webhook, no auth)
  // ---------------------------------------------------------------------------

  async mpesaCallback(body: unknown) {
    const payload = body as {
      Body?: {
        stkCallback?: {
          CheckoutRequestID: string;
          ResultCode: number;
        };
      };
    };

    const callback = payload?.Body?.stkCallback;
    if (!callback) {
      return { ResultCode: 0, ResultDesc: 'Accepted' };
    }

    const { CheckoutRequestID, ResultCode } = callback;

    const payment = await this.prisma.payment.findUnique({
      where: { providerRef: CheckoutRequestID },
    });

    if (!payment) {
      this.logger.warn(`M-Pesa callback: payment not found for ref ${CheckoutRequestID}`);
      return { ResultCode: 0, ResultDesc: 'Accepted' };
    }

    if (ResultCode === 0) {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'COMPLETED',
          webhookPayload: body as never,
          confirmedAt: new Date(),
        },
      });

      if (payment.userId && payment.packageId) {
        await this.createOrRenewSubscription(payment.userId, payment.packageId, payment.id);
      }
    } else {
      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', webhookPayload: body as never },
      });
    }

    return { ResultCode: 0, ResultDesc: 'Accepted' };
  }

  // ---------------------------------------------------------------------------
  // Task 13.3 — POST /payments/stripe/create-checkout
  // ---------------------------------------------------------------------------

  async stripeCreateCheckout(
    userId: string,
    packageId: string,
    successUrl: string,
    cancelUrl: string,
  ) {
    const pkg = await this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } });
    if (!pkg || !pkg.active) {
      throw new NotFoundException('Package not found');
    }

    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const stripe = this.getStripe();

    // Use priceUsd if set, otherwise fall back to priceKes (treat as USD cents for sandbox)
    const priceAmount = pkg.priceUsd ?? pkg.priceKes;
    const currency = pkg.priceUsd ? 'usd' : 'kes';
    const unitAmount = Math.round(Number(priceAmount) * 100);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email,
      line_items: [
        {
          price_data: {
            currency,
            product_data: { name: pkg.name },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      metadata: { userId, packageId },
      success_url: successUrl,
      cancel_url: cancelUrl,
    });

    await this.prisma.payment.create({
      data: {
        userId,
        packageId,
        provider: 'STRIPE',
        amount: priceAmount,
        currency: currency.toUpperCase(),
        status: 'PENDING',
        providerRef: session.id,
      },
    });

    return { checkoutUrl: session.url };
  }

  // ---------------------------------------------------------------------------
  // Task 13.4 — POST /payments/stripe/webhook (webhook, no auth, raw body)
  // ---------------------------------------------------------------------------

  async stripeWebhook(rawBody: Buffer, signature: string) {
    const { STRIPE_WEBHOOK_SECRET } = getEnv();
    if (!STRIPE_WEBHOOK_SECRET) {
      throw new BadRequestException('Stripe webhook secret not configured');
    }
    const stripe = this.getStripe();

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, signature, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      this.logger.error(`Stripe webhook signature verification failed: ${(err as Error).message}`);
      throw new BadRequestException('Invalid Stripe webhook signature');
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session;
      const { userId, packageId } = (session.metadata ?? {}) as {
        userId?: string;
        packageId?: string;
      };

      const payment = await this.prisma.payment.findUnique({
        where: { providerRef: session.id },
      });

      if (payment) {
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: { status: 'COMPLETED', confirmedAt: new Date() },
        });

        if (userId && packageId) {
          await this.createOrRenewSubscription(userId, packageId, payment.id);
        }
      }
    }

    return { received: true };
  }

  // ---------------------------------------------------------------------------
  // Task 13.5 — GET /subscriptions/current
  // ---------------------------------------------------------------------------

  async getCurrentSubscription(userId: string) {
    const now = new Date();
    return this.prisma.subscription.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
        expiresAt: { gt: now },
      },
      include: { package: true },
      orderBy: { expiresAt: 'desc' },
    });
  }

  // ---------------------------------------------------------------------------
  // Task 13.6 — GET /payments/history
  // ---------------------------------------------------------------------------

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
          provider: true,
          amount: true,
          currency: true,
          status: true,
          createdAt: true,
          package: { select: { name: true } },
        },
      }),
    ]);

    return {
      data: payments,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }

  // ---------------------------------------------------------------------------
  // Internal helper: create or renew a subscription after payment confirms
  // ---------------------------------------------------------------------------

  private async createOrRenewSubscription(
    userId: string,
    packageId: string,
    paymentId: string,
  ): Promise<void> {
    const pkg = await this.prisma.subscriptionPackage.findUnique({ where: { id: packageId } });
    if (!pkg) return;

    const now = new Date();
    const expiresAt = new Date(now.getTime() + pkg.listingDurationDays * 24 * 60 * 60 * 1000);

    // Cancel any existing active subscription for this user
    await this.prisma.subscription.updateMany({
      where: { userId, status: 'ACTIVE' },
      data: { status: 'CANCELLED', cancelledAt: now },
    });

    const subscription = await this.prisma.subscription.create({
      data: {
        userId,
        packageId,
        startsAt: now,
        expiresAt,
        source: 'PAYMENT',
        status: 'ACTIVE',
      },
    });

    // Link payment to new subscription
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { subscriptionId: subscription.id },
    });

    // Task 14.4 — Requirement 17.2: PAYMENT_CONFIRMED notification
    await this.notifications.dispatch({
      userId,
      event: 'PAYMENT_CONFIRMED',
      subject: 'Payment confirmed',
      body: `Your payment for ${pkg.name} has been confirmed. Your subscription is active until ${expiresAt.toLocaleDateString('en-KE')}.`,
      data: { packageId, paymentId, subscriptionId: subscription.id },
    });
  }
}
