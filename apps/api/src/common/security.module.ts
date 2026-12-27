import { Global, Module } from '@nestjs/common';
import { SessionGuard, OptionalSessionGuard } from './session.guard';
import { RolesGuard } from './roles.guard';
import { RateLimitGuard } from './rate-limit.guard';
import { AuditService } from './audit.service';
import { MailService } from './mail.service';
import { RedactInterceptor } from './redact.interceptor';

// MailService is provided once here (global module) so AuthService and
// AdminService can inject it without each feature module re-providing it.

@Global()
@Module({
  providers: [
    SessionGuard,
    OptionalSessionGuard,
    RolesGuard,
    RateLimitGuard,
    AuditService,
    MailService,
    RedactInterceptor,
  ],
  exports: [
    SessionGuard,
    OptionalSessionGuard,
    RolesGuard,
    RateLimitGuard,
    AuditService,
    MailService,
    RedactInterceptor,
  ],
})
export class SecurityModule {}
