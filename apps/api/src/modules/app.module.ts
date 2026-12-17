import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { SearchModule } from '../search/search.module';
import { HealthModule } from '../health/health.module';
import { ListingsModule } from '../listings/listings.module';

@Module({
  imports: [DatabaseModule, SearchModule, HealthModule, ListingsModule],
})
export class AppModule {}
