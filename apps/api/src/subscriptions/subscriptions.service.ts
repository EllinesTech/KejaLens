import { ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma, SubscriptionPackage } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class SubscriptionsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPackages() {
    return this.prisma.subscriptionPackage.findMany({
      where: { active: true },
      orderBy: { priceKes: 'asc' },
    });
  }

  async getActiveSubscription(ownerId: string, orgId?: string) {
    const now = new Date();
    return this.prisma.subscription.findFirst({
      where: {
        OR: [
          { userId: orgId ? undefined : ownerId },
          { orgId: orgId ?? undefined },
        ],
        status: 'ACTIVE',
        expiresAt: { gt: now },
      },
      include: { package: true },
      orderBy: { expiresAt: 'desc' },
    });
  }

  async resolveEntitlements(listing: { orgId?: string | null; advertiserId: string }): Promise<string[]> {
    const sub = await this.getActiveSubscription(
      listing.advertiserId,
      listing.orgId ?? undefined,
    );
    return sub?.package.entitlements ?? [];
  }

  async findUpgradePackage(missingKey: string) {
    const packages = await this.prisma.subscriptionPackage.findMany({
      where: { active: true },
      orderBy: { priceKes: 'asc' },
    });
    return packages.find((p: SubscriptionPackage) => p.entitlements.includes(missingKey as never)) ?? null;
  }

  async enforceQuota(
    tx: Prisma.TransactionClient,
    ownerId: string,
    orgId?: string,
  ): Promise<void> {
    // Lock the subscription or user row
    const sub = orgId
      ? await tx.subscription.findFirst({
          where: { orgId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
          include: { package: true },
        })
      : await tx.subscription.findFirst({
          where: { userId: ownerId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
          include: { package: true },
        });

    // Count current PUBLISHED/PENDING_REVIEW listings
    const currentCount = await tx.listing.count({
      where: {
        OR: [
          { advertiserId: ownerId },
          ...(orgId ? [{ orgId }] : []),
        ],
        status: { in: ['PUBLISHED', 'PENDING_REVIEW'] },
      },
    });

    const quota = sub?.package.listingQuota ?? 1;
    if (currentCount >= quota) {
      throw new ForbiddenException({
        reason: 'QUOTA_EXCEEDED',
        currentCount,
        quota,
      });
    }
  }

  async adminGrantSubscription(data: {
    userId?: string;
    orgId?: string;
    packageCode: string;
    source: string;
  }) {
    const pkg = await this.prisma.subscriptionPackage.findUniqueOrThrow({
      where: { code: data.packageCode },
    });
    const now = new Date();
    const expiresAt = new Date(now.getTime() + pkg.listingDurationDays * 24 * 60 * 60 * 1000);
    return this.prisma.subscription.create({
      data: {
        userId: data.userId,
        orgId: data.orgId,
        packageId: pkg.id,
        startsAt: now,
        expiresAt,
        source: data.source as never,
        status: 'ACTIVE',
      },
    });
  }

  async cancelSubscription(id: string) {
    return this.prisma.subscription.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }
}
