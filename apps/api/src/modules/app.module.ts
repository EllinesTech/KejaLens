import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { LoggingMiddleware } from '../common/logging.middleware';
import { DatabaseModule } from '../database/database.module';
import { SearchModule } from '../search/search.module';
import { HealthModule } from '../health/health.module';
import { ListingsModule } from '../listings/listings.module';
import { SecurityModule } from '../common/security.module';
import { AuthModule } from '../auth/auth.module';
import { AccountsModule } from '../accounts/accounts.module';
import { OrganizationsModule } from '../organizations/organizations.module';
import { VerificationModule } from '../verification/verification.module';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { ReportsModule } from '../reports/reports.module';
import { AdminModule } from '../admin/admin.module';
import { ConsentModule } from '../consent/consent.module';
import { EnquiriesModule } from '../enquiries/enquiries.module';
import { PaymentsModule } from '../payments/payments.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LocationsModule } from '../locations/locations.module';
import { SupportModule } from '../support/support.module';
import { CommunicationModule } from '../communication/communication.module';
import { BackupModule } from '../backup/backup.module';
import { PrivateDocsModule } from '../private-docs/private-docs.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    DatabaseModule,
    SearchModule,
    HealthModule,
    SecurityModule,
    ListingsModule,
    AuthModule,
    AccountsModule,
    OrganizationsModule,
    VerificationModule,
    SubscriptionsModule,
    ReportsModule,
    AdminModule,
    ConsentModule,
    EnquiriesModule,
    PaymentsModule,
    NotificationsModule,
    LocationsModule,
    SupportModule,
    CommunicationModule,
    BackupModule,
    PrivateDocsModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(LoggingMiddleware).forRoutes('*');
  }
}
