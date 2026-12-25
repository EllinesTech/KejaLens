/**
 * Task 14.1 — SMS adapter (Africa's Talking)
 *
 * Sends a plain-text SMS via the Africa's Talking Messaging API.
 * When AT_API_KEY / AT_USERNAME are absent the message is logged only (dev
 * stub).
 */
import { Injectable, Logger } from '@nestjs/common';
import AfricasTalking from 'africastalking';
import type { NotificationAdapter, NotificationPayload } from '../notification-adapter.interface';

@Injectable()
export class SmsAdapter implements NotificationAdapter {
  readonly channel = 'SMS' as const;
  private readonly logger = new Logger(SmsAdapter.name);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private sms: any | null = null;

  constructor() {
    const apiKey = process.env.AT_API_KEY;
    const username = process.env.AT_USERNAME;
    if (apiKey && username) {
      const at = AfricasTalking({ apiKey, username });
      this.sms = at.SMS;
    }
  }

  async send(payload: NotificationPayload): Promise<void> {
    if (this.sms) {
      await this.sms.send({
        to: [payload.to],
        message: payload.body,
        from: process.env.AT_SENDER_ID || undefined,
      });
    } else {
      this.logger.log(`[sms:stub] to=${payload.to} body="${payload.body}"`);
    }
  }
}
