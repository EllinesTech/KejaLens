import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { SearchModule } from '../search/search.module';
import { HealthModule } from '../health/health.module';

@Module({
  imports: [DatabaseModule, SearchModule, HealthModule],
})
export class AppModule {}
