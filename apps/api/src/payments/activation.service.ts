import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { AuditService } from '../common/audit.service';

export type ActivationSource =
  | 'PAYSTACK_VERIFY'
  | 'PAYSTACK_WEBHOOK'
  | 'PAYPAL_CAPTURE'
  | 'PAYPAL_WEBHOOK'
  | 'ADMIN_APPROVE';

export interface ActivationVerification {
  verifiedAmountKes: number;
  verifiedCurrency: string;
  source: ActivationSource;
  actorUserId?: string;
  actorRole?: string;
}

export interface ActivationOutcome {
  activated: boolean;
  reason?: string;
}

/**
 * ActivationService — the single, hardened path that turns a Payment into an
 * active Subscription.
 *
 * Security rules enforced here (Phase 1B Goal 2 §5):
 *  - The Payment row is claimed idempotently via `processedAt` before any
 *    activation work starts, so duplicate webhook deliveries and repeated
 *    verification calls can never double-activate a package.
 *  - Only a provider-verified success (or an explicit Super Admin approval of a
 *    manual payment) reaches the claim, and even then the verified amount and
 *    currency are re-checked against the order.
 *  - Amount/currency mismatches mark the payment FAILED with a failureReason
 *    and write an audit entry; nothing is activated.
 */
@Injectable()
export class ActivationService {
  private readonly logger = new Logger(ActivationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
  ) {}

  async activateFromVerifiedPayment(
    paymentId: string,
    verification: ActivationVerification,
  ): Promise<ActivationOutcome> {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    const pkg = payment.packageId
      ? await this.prisma.subscriptionPackage.findUnique({ where: { id: payment.packageId } })
      : null;

    // Idempotency claim: exactly one caller wins the processedAt stamp.
    const claimed = await this.prisma.payment.updateMany({
      where: { id: payment.id, processedAt: null, status: 'PENDING' },
      data: { processedAt: new Date() },
    });
    if (claimed.count === 0) {
      return { activated: false, reason: 'already_processed' };
    }

    const expectedAmount = Number(payment.amountKes);
    if (!(verification.verifiedAmountKes >= expectedAmount)) {
      await this.markRejected(
        payment.id,
        `verified amount ${verification.verifiedAmountKes} is below the expected amount ${expectedAmount}`,
        verification,
      );
      await this.audit.log({
        actorUserId: verification.actorUserId,
        actorRole: verification.actorRole ?? 'SYSTEM',
        action: 'payments.rejected_amount_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        detailJson: JSON.stringify({
          paymentId: payment.id,
          provider: payment.provider,
          source: verification.source,
          expectedAmountKes: expectedAmount,
          verifiedAmountKes: verification.verifiedAmountKes,
        }),
      });
      return { activated: false, reason: 'amount_mismatch' };
    }

    if (
      typeof verification.verifiedCurrency === 'string' &&
      verification.verifiedCurrency.toUpperCase() !== payment.currency.toUpperCase()
    ) {
      await this.markRejected(
        payment.id,
        `verified currency ${verification.verifiedCurrency} does not match order currency ${payment.currency}`,
        verification,
      );
      await this.audit.log({
        actorUserId: verification.actorUserId,
        actorRole: verification.actorRole ?? 'SYSTEM',
        action: 'payments.rejected_currency_mismatch',
        entityType: 'payment',
        entityId: payment.id,
        detailJson: JSON.stringify({
          paymentId: payment.id,
          provider: payment.provider,
          source: verification.source,
          expectedCurrency: payment.currency,
          verifiedCurrency: verification.verifiedCurrency,
        }),
      });
      return { activated: false, reason: 'currency_mismatch' };
    }

    const now = new Date();
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'CONFIRMED',
        confirmedAt: now,
        verifiedAmountKes: verification.verifiedAmountKes,
        verifiedCurrency: verification.verifiedCurrency,
      },
    });

    let subscriptionId: string | null = null;
    if (payment.packageId && pkg) {
      const expiresAt = new Date(
        now.getTime() + pkg.listingDurationDays * 24 * 60 * 60 * 1000,
      );

      // Replace any existing active subscription for this user.
      await this.prisma.subscription.updateMany({
        where: { userId: payment.userId ?? undefined, status: 'ACTIVE' },
        data: { status: 'CANCELLED', cancelledAt: now },
      });

      const subscription = await this.prisma.subscription.create({
        data: {
          userId: payment.userId ?? undefined,
          packageId: payment.packageId,
          startsAt: now,
          expiresAt,
          source: 'PAYMENT',
          status: 'ACTIVE',
        },
      });
      subscriptionId = subscription.id;

      await this.prisma.payment.update({
        where: { id: payment.id },
        data: { subscriptionId: subscription.id },
      });

      if (payment.userId) {
        await this.notifications.dispatch({
          userId: payment.userId,
          event: 'PAYMENT_CONFIRMED',
          subject: 'Payment confirmed',
          body: `Your payment for ${pkg.name} has been confirmed. Your subscription is active until ${expiresAt.toLocaleDateString('en-KE')}.`,
          data: {
            packageId: payment.packageId,
            paymentId: payment.id,
            subscriptionId: subscription.id,
          },
        });
      }
    }

    await this.audit.log({
      actorUserId: verification.actorUserId ?? payment.userId ?? undefined,
      actorRole: verification.actorRole ?? 'SYSTEM',
      action: 'payments.activated',
      entityType: 'payment',
      entityId: payment.id,
      detailJson: JSON.stringify({
        paymentId: payment.id,
        provider: payment.provider,
        source: verification.source,
        reference: payment.reference,
        subscriptionId,
      }),
    });

    return { activated: true, reason: subscriptionId ? undefined : 'confirmed_without_package' };
  }

  /** Super Admin rejection of a manual (Pochi/Equity) payment — never activates. */
  async rejectPayment(
    paymentId: string,
    review: { actorUserId: string; actorRole?: string; reason: string },
  ): Promise<void> {
    const payment = await this.prisma.payment.findUnique({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundException('Payment not found');
    }
    const now = new Date();
    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'FAILED',
        failureReason: `admin rejection: ${review.reason}`,
        reviewedBy: review.actorUserId,
        reviewedAt: now,
        reviewNote: review.reason,
        processedAt: payment.processedAt ?? now,
      },
    });
    await this.audit.log({
      actorUserId: review.actorUserId,
      actorRole: review.actorRole ?? 'SUPER_ADMIN',
      action: 'payments.rejected',
      entityType: 'payment',
      entityId: payment.id,
      detailJson: JSON.stringify({
        paymentId: payment.id,
        provider: payment.provider,
        reason: review.reason,
      }),
    });
    this.logger.log(`Payment ${payment.id} rejected by admin ${review.actorUserId}`);
  }

  private async markRejected(
    paymentId: string,
    failureReason: string,
    verification: ActivationVerification,
  ): Promise<void> {
    await this.prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'FAILED', failureReason },
    });
    void verification;
  }
}
