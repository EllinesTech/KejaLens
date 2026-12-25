/**
 * Task 14.1 — In-App adapter (database insert)
 *
 * Inserts a Notification row keyed by userId.  `payload.to` must be the userId.
 */
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import type { NotificationAdapter, NotificationPayload } from '../notification-adapter.interface';

@Injectable()
export class InAppAdapter implements NotificationAdapter {
  readonly channel = 'IN_APP' as const;
  private readonly logger = new Logger(InAppAdapter.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(payload: NotificationPayload): Promise<void> {
    await this.prisma.notification.create({
      data: {
        userId: payload.to,
        type: (payload.data?.['eventType'] as string) ?? 'GENERIC',
        channel: 'IN_APP',
        payload: { subject: payload.subject, body: payload.body, ...payload.data },
        sentAt: new Date(),
      },
    });
    this.logger.debug(`[in-app] userId=${payload.to} subject="${payload.subject}"`);
  }
}
