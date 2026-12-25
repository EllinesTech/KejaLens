import { Module } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';
import { R2Service } from '../storage/r2.service';

// DatabaseModule and SearchModule are @Global, so PrismaService and SearchService
// resolve without explicit imports here.
@Module({
  imports: [SubscriptionsModule],
  controllers: [ListingsController],
  providers: [ListingsService, R2Service],
  exports: [ListingsService],
})
export class ListingsModule {}
