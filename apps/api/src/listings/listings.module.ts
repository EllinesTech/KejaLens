import { Module } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';
import { SubscriptionsModule } from '../subscriptions/subscriptions.module';

// DatabaseModule and SearchModule are @Global, so PrismaService and SearchService
// resolve without explicit imports here.
@Module({
  imports: [SubscriptionsModule],
  controllers: [ListingsController],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}
