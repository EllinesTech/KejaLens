import { Module } from '@nestjs/common';
import { EnquiriesController } from './enquiries.controller';
import { EnquiriesService } from './enquiries.service';

// DatabaseModule (PrismaService) and SecurityModule (AuditService, MailService,
// SessionGuard) are @Global, so they resolve without being imported here.
@Module({
  controllers: [EnquiriesController],
  providers: [EnquiriesService],
})
export class EnquiriesModule {}
