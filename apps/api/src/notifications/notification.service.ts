/**
 * Tasks 14.3 · 14.4 · 14.6 — NotificationService
 *
 * Resolves channel adapters from user preferences, dispatches the send, and
 * records a Notification row.  Wraps each adapter call in at-least-once retry
 * logic (task 14.6): one immediate retry on failure, then marks `failedAt`.
 *
 * Supported event types (task 14.4, Requirement 17.2 — 15 events):
 *   REGISTRATION | EMAIL_VERIFICATION | LISTING_APPROVED | LISTING_REJECTED |
 *   NEW_ENQUIRY | NEW_MESSAGE | VIEWING_CONFIRMED | PAYMENT_CONFIRMED |
 *   SUBSCRIPTION_RENEWAL_REMINDER | LISTING_EXPIRY_WARNING | PRICE_CHANGE |
 *   SAVED_SEARCH_MATCH | SECURITY_EVENT | PASSWORD_CHANGE | SUPPORT_TICKET_UPDATE
 */
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { EmailAdapter } from './adapters/email.adapter';
import { SmsAdapter } from './adapters/sms.adapter';
import { InAppAdapter } from './adapters/in-app.adapter';
import { PushAdapter } from './adapters/push.adapter';
import type { NotificationAdapter } from './notification-adapter.interface';

export type NotificationEvent =
  | 'REGISTRATION'
  | 'EMAIL_VERIFICATION'
  | 'LISTING_APPROVED'
  | 'LISTING_REJECTED'
  | 'NEW_ENQUIRY'
  | 'NEW_MESSAGE'
  | 'VIEWING_CONFIRMED'
  | 'PAYMENT_CONFIRMED'
  | 'SUBSCRIPTION_RENEWAL_REMINDER'
  | 'LISTING_EXPIRY_WARNING'
  | 'PRICE_CHANGE'
  | 'SAVED_SEARCH_MATCH'
  | 'SECURITY_EVENT'
  | 'PASSWORD_CHANGE'
  | 'SUPPORT_TICKET_UPDATE'
  // convenience alias used by existing code (enquiry replies, viewing, appeals)
  | 'ENQUIRY_REPLY'
  | 'VIEWING_ARRANGED'
  | 'SUSPENSION_APPEAL_SUBMITTED'
  | 'BACKUP_FAILURE';

/** Whether an event is considered marketing (requires opt-in consent). */
const MARKETING_EVENTS = new Set<NotificationEvent>([
  'SUBSCRIPTION_RENEWAL_REMINDER',
  'SAVED_SEARCH_MATCH',
  'PRICE_CHANGE',
]);

export interface DispatchInput {
  /** Target user id. */
  userId: string;
  event: NotificationEvent;
  subject: string;
  body: string;
  /** Additional payload stored on the Notification row. */
  data?: Record<string, unknown>;
  /**
   * Override channels to use.  When omitted, channels are resolved from the
   * user's notification preferences (defaulting to IN_APP only).
   */
  channels?: Array<'EMAIL' | 'SMS' | 'IN_APP' | 'PUSH'>;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  private readonly adapterMap: Record<string, NotificationAdapter>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailAdapter: EmailAdapter,
    private readonly smsAdapter: SmsAdapter,
    private readonly inAppAdapter: InAppAdapter,
    private readonly pushAdapter: PushAdapter,
  ) {
    this.adapterMap = {
      EMAIL: emailAdapter,
      SMS: smsAdapter,
      IN_APP: inAppAdapter,
      PUSH: pushAdapter,
    };
  }

  /**
   * Dispatch a notification for a named event to a single user.
   * Channel selection, marketing consent check, and retry happen here.
   */
  async dispatch(input: DispatchInput): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: input.userId } });
    if (!user) return;

    // Marketing consent gate (task 14.5 / Requirement 17.4)
    if (MARKETING_EVENTS.has(input.event) && !user.marketingConsentAt) {
      this.logger.debug(
        `[notify] skipped marketing event=${input.event} userId=${input.userId} (no consent)`,
      );
      return;
    }

    const channels = input.channels ?? this.resolveChannels(user, input.event);

    for (const channelKey of channels) {
      const adapter = this.adapterMap[channelKey];
      if (!adapter) continue;

      // For email/SMS we need the actual address; for in-app/push we use userId.
      const to =
        channelKey === 'EMAIL'
          ? user.email
          : channelKey === 'SMS'
            ? user.phone ?? ''
            : user.id;

      if ((channelKey === 'SMS' || channelKey === 'EMAIL') && !to) continue;

      await this.sendWithRetry(adapter, {
        to,
        subject: input.subject,
        body: input.body,
        data: { eventType: input.event, ...input.data },
      });
    }
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  /**
   * Resolve which channels to use based on the user's preferences JSON.
   * Schema: { notificationPrefs: { [event]: { email, sms, inApp, push } } }
   * Falls back to IN_APP for all events.
   */
  private resolveChannels(
    user: { preferencesJson: string | null },
    event: NotificationEvent,
  ): Array<'EMAIL' | 'SMS' | 'IN_APP' | 'PUSH'> {
    let prefs: Record<string, unknown>;
    try {
      prefs = JSON.parse(user.preferencesJson ?? '{}');
    } catch {
      prefs = {};
    }

    const notifPrefs = (prefs['notificationPrefs'] ?? {}) as Record<
      string,
      { email?: boolean; sms?: boolean; inApp?: boolean; push?: boolean }
    >;
    const eventPrefs = notifPrefs[event];

    if (!eventPrefs) return ['IN_APP'];

    const channels: Array<'EMAIL' | 'SMS' | 'IN_APP' | 'PUSH'> = [];
    if (eventPrefs.email) channels.push('EMAIL');
    if (eventPrefs.sms) channels.push('SMS');
    if (eventPrefs.inApp !== false) channels.push('IN_APP'); // default on
    if (eventPrefs.push) channels.push('PUSH');
    return channels.length > 0 ? channels : ['IN_APP'];
  }

  /**
   * Task 14.6 — at-least-once delivery: attempt once, retry once on failure.
   * On persistent failure `failedAt` is set on the Notification row.
   */
  private async sendWithRetry(
    adapter: NotificationAdapter,
    payload: Parameters<NotificationAdapter['send']>[0],
  ): Promise<void> {
    // For IN_APP the adapter itself writes the row, so we only need the retry wrapper.
    // For other channels we write a Notification row to track delivery.
    let rowId: string | null = null;

    if (adapter.channel !== 'IN_APP') {
      // Store only subject and structured data — never the message body — to prevent
      // message content from being persisted in notification rows.
      const row = await this.prisma.notification.create({
        data: {
          userId: payload.to,
          type: (payload.data?.['eventType'] as string) ?? 'GENERIC',
          channel: adapter.channel as 'EMAIL' | 'SMS' | 'PUSH',
          payload: { subject: payload.subject, ...payload.data },
        },
      });
      rowId = row.id;
    }

    const attempt = async () => adapter.send(payload);

    try {
      await attempt();
      if (rowId) {
        await this.prisma.notification.update({
          where: { id: rowId },
          data: { sentAt: new Date() },
        });
      }
    } catch (firstErr) {
      this.logger.warn(
        `[notify] first attempt failed channel=${adapter.channel} to=${payload.to}: ${firstErr}`,
      );
      // Single retry
      try {
        await attempt();
        if (rowId) {
          await this.prisma.notification.update({
            where: { id: rowId },
            data: { sentAt: new Date() },
          });
        }
      } catch (secondErr) {
        this.logger.error(
          `[notify] retry failed channel=${adapter.channel} to=${payload.to}: ${secondErr}`,
        );
        if (rowId) {
          await this.prisma.notification.update({
            where: { id: rowId },
            data: { failedAt: new Date() },
          });
        }
      }
    }
  }
}
