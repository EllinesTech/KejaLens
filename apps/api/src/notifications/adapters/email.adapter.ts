/**
 * Task 14.1 — Email adapter (Resend)
 *
 * Delegates to the shared MailService so we reuse the same Resend client and
 * stub behaviour that the rest of the codebase already relies on.
 */
import { Injectable, Logger } from '@nestjs/common';
import { MailService } from '../../common/mail.service';
import type { NotificationAdapter, NotificationPayload } from '../notification-adapter.interface';

@Injectable()
export class EmailAdapter implements NotificationAdapter {
  readonly channel = 'EMAIL' as const;
  private readonly logger = new Logger(EmailAdapter.name);

  constructor(private readonly mail: MailService) {}

  async send(payload: NotificationPayload): Promise<void> {
    await this.mail.send({
      to: payload.to,
      subject: payload.subject,
      text: payload.body,
    });
    this.logger.debug(`[email] sent to=${payload.to} subject="${payload.subject}"`);
  }
}
