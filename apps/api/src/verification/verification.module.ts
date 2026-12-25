import { Module } from '@nestjs/common';
import { VerificationController } from './verification.controller';
import { AdminVerificationController } from './admin-verification.controller';
import { VerificationService } from './verification.service';
import { AuditService } from '../common/audit.service';

@Module({
  controllers: [VerificationController, AdminVerificationController],
  providers: [VerificationService, AuditService],
  exports: [VerificationService],
})
export class VerificationModule {}
