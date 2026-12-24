import { Global, Module } from '@nestjs/common';
import { SearchService } from './search.service';
import { SearchAdminController } from './search-admin.controller';

@Global()
@Module({
  controllers: [SearchAdminController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}
