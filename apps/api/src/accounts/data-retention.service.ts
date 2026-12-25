import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';

/** Weekly purge — Sunday 03:00 UTC (task 18.8). */
@Injectable()
export class DataRetentionService {
  private readonly logger = new Logger(DataRetentionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Cron('0 3 * * 0', { timeZone: 'UTC' })
  async runRetentionPurge(): Promise<void> {
    this.logger.log('Starting weekly data-retention purge');

    const now = new Date();

    // 1. Delete AuditEvent rows older than 2 years.
    const twoYearsAgo = new Date(now.getTime() - 2 * 365 * 24 * 60 * 60 * 1000);
    const { count: deletedAuditEvents } = await this.prisma.auditEvent.deleteMany({
      where: { createdAt: { lt: twoYearsAgo } },
    });

    // 2. Delete read Notification rows older than 90 days.
    const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const { count: deletedNotifications } = await this.prisma.notification.deleteMany({
      where: {
        readAt: { not: null },
        createdAt: { lt: ninetyDaysAgo },
      },
    });

    // 3. Delete ARCHIVED listings older than 1 year with no active enquiries.
    const oneYearAgo = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    const staleListings = await this.prisma.listing.findMany({
      where: {
        status: 'ARCHIVED' as never,
        updatedAt: { lt: oneYearAgo },
      },
      select: {
        id: true,
        _count: { select: { enquiries: { where: { status: { in: ['OPEN', 'REPLIED', 'VIEWING_ARRANGED'] as never[] } } } } },
      },
    });
    const listingIdsToDelete = staleListings
      .filter((l) => l._count.enquiries === 0)
      .map((l) => l.id);

    const { count: deletedListings } = await this.prisma.listing.deleteMany({
      where: { id: { in: listingIdsToDelete } },
    });

    // 4. Record the purge in AuditEvent.
    await this.audit.log({
      action: 'DATA_RETENTION_PURGE',
      entityType: 'System',
      entityId: 'retention',
      detailJson: JSON.stringify({ deletedAuditEvents, deletedNotifications, deletedListings }),
    });

    this.logger.log(
      `Retention purge complete: auditEvents=${deletedAuditEvents}, notifications=${deletedNotifications}, listings=${deletedListings}`,
    );
  }
}
