import { Module } from '@nestjs/common';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';
import { SupportAdminController } from './support-admin.controller';

// DatabaseModule (PrismaService) and SecurityModule (MailService, SessionGuard, RolesGuard)
// are @Global, so they resolve without being imported here.
@Module({
  controllers: [SupportController, SupportAdminController],
  providers: [SupportService],
})
export class SupportModule {}
