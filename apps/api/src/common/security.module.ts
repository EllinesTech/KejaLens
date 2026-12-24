import { Global, Module } from '@nestjs/common';
import { SessionGuard } from './session.guard';
import { RolesGuard } from './roles.guard';
import { RateLimitGuard } from './rate-limit.guard';
import { AuditService } from './audit.service';
import { MailService } from './mail.service';
import { RedactInterceptor } from './redact.interceptor';

@Global()
@Module({
  providers: [
    SessionGuard,
    RolesGuard,
    RateLimitGuard,
    AuditService,
    MailService,
    RedactInterceptor,
  ],
  exports: [
    SessionGuard,
    RolesGuard,
    RateLimitGuard,
    AuditService,
    MailService,
    RedactInterceptor,
  ],
})
export class SecurityModule {}
