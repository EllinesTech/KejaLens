import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller';
import { PaymentsAdminController } from './payments-admin.controller';
import { PaymentsService } from './payments.service';
import { ActivationService } from './activation.service';

// PrismaService (DatabaseModule), NotificationService (NotificationsModule)
// and AuditService (SecurityModule) are global singletons, so they resolve
// without explicit module imports here.
@Module({
  controllers: [PaymentsController, PaymentsAdminController],
  providers: [PaymentsService, ActivationService],
  exports: [PaymentsService, ActivationService],
})
export class PaymentsModule {}
