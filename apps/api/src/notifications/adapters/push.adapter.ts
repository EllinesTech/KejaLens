/**
 * Task 14.2 — Web-push adapter
 *
 * Delivers a push message to every PushSubscription stored for the user.
 * VAPID keys are read from VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT
 * environment variables.  When the keys are absent the push is logged only.
 *
 * PushSubscription objects are stored in `User.preferencesJson` under the key
 * `pushSubscriptions: PushSubscriptionJSON[]`.  The service worker on the client
 * side is responsible for subscribing and POSTing the subscription to
 * PUT /api/v1/notifications/preferences (task 14.5).
 */
import { Injectable, Logger } from '@nestjs/common';
import webpush from 'web-push';
import { PrismaService } from '../../database/prisma.service';
import type { NotificationAdapter, NotificationPayload } from '../notification-adapter.interface';

@Injectable()
export class PushAdapter implements NotificationAdapter {
  readonly channel = 'PUSH' as const;
  private readonly logger = new Logger(PushAdapter.name);
  private readonly ready: boolean;

  constructor(private readonly prisma: PrismaService) {
    const publicKey = process.env.VAPID_PUBLIC_KEY;
    const privateKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT ?? 'mailto:support@kejalens.co.ke';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      this.ready = true;
    } else {
      this.ready = false;
    }
  }

  async send(payload: NotificationPayload): Promise<void> {
    // `payload.to` is the userId
    const user = await this.prisma.user.findUnique({ where: { id: payload.to } });
    if (!user) return;

    let prefs: Record<string, unknown>;
    try {
      prefs = JSON.parse(user.preferencesJson ?? '{}');
    } catch {
      prefs = {};
    }

    const subs = (prefs['pushSubscriptions'] as webpush.PushSubscription[] | undefined) ?? [];
    if (subs.length === 0) {
      this.logger.debug(`[push] no subscriptions for userId=${payload.to}`);
      return;
    }

    const notification = JSON.stringify({
      title: payload.subject,
      body: payload.body,
      data: payload.data,
    });

    for (const sub of subs) {
      if (!this.ready) {
        this.logger.log(`[push:stub] userId=${payload.to} title="${payload.subject}"`);
        continue;
      }
      await webpush.sendNotification(sub, notification);
    }
  }
}
