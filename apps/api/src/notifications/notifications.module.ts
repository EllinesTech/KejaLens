/**
 * NotificationsModule — tasks 14.1–14.6
 *
 * Provides NotificationService as a global singleton so any other module
 * (listings, enquiries, auth, payments …) can inject it without importing
 * this module explicitly.
 */
import { Global, Module } from '@nestjs/common';
import { EmailAdapter } from './adapters/email.adapter';
import { SmsAdapter } from './adapters/sms.adapter';
import { InAppAdapter } from './adapters/in-app.adapter';
import { PushAdapter } from './adapters/push.adapter';
import { NotificationService } from './notification.service';
import { NotificationsController } from './notifications.controller';

@Global()
@Module({
  providers: [EmailAdapter, SmsAdapter, InAppAdapter, PushAdapter, NotificationService],
  controllers: [NotificationsController],
  exports: [NotificationService],
})
export class NotificationsModule {}
