import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private resend: Resend | null = null;
  private readonly fromAddress = 'KejaLens <noreply@kejalens.co.ke>';

  constructor() {
    const key = process.env.RESEND_API_KEY;
    if (key) {
      this.resend = new Resend(key);
    }
  }

  async send(input: { to: string; subject: string; text: string }): Promise<void> {
    if (this.resend) {
      await this.resend.emails.send({
        from: this.fromAddress,
        to: input.to,
        subject: input.subject,
        text: input.text,
      });
    } else {
      this.logger.log(`[mail:stub] to=${input.to} subject="${input.subject}"`);
    }
  }

  async sendVerificationEmail(to: string, verificationToken: string): Promise<void> {
    await this.send({
      to,
      subject: 'Verify your KejaLens account',
      text: `Welcome to KejaLens. Verify your email with this token: ${verificationToken}`,
    });
  }

  async sendPasswordResetEmail(to: string, resetToken: string): Promise<void> {
    await this.send({
      to,
      subject: 'Reset your KejaLens password',
      text: `A password reset was requested for your KejaLens account. Token: ${resetToken}`,
    });
  }

  async sendSecurityAlertEmail(to: string, detail: string): Promise<void> {
    await this.send({
      to,
      subject: 'Security alert: new sign-in to your KejaLens account',
      text: `We noticed ${detail}. If this was not you, reset your password immediately.`,
    });
  }

  async sendAccountLockAlertEmail(to: string): Promise<void> {
    await this.send({
      to,
      subject: 'Your KejaLens account was temporarily locked',
      text:
        'Too many failed sign-in attempts occurred. Sign-in is blocked for 15 minutes. ' +
        'If this was not you, reset your password.',
    });
  }

  async sendMfaEnforcedEmail(to: string): Promise<void> {
    await this.send({
      to,
      subject: 'Multi-factor authentication is now required for your account',
      text:
        'An administrator has required multi-factor authentication for your KejaLens account. ' +
        'You will be asked to enrol at your next sign-in.',
    });
  }
}
