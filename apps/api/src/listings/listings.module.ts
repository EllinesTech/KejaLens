import { Module } from '@nestjs/common';
import { ListingsController } from './listings.controller';
import { ListingsService } from './listings.service';
import { InternalTokenGuard } from './internal-token.guard';

// DatabaseModule and SearchModule are @Global, so PrismaService and SearchService
// resolve without explicit imports here.
@Module({
  controllers: [ListingsController],
  providers: [ListingsService, InternalTokenGuard],
})
export class ListingsModule {}
