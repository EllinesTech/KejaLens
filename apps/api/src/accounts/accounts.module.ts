import { Module } from '@nestjs/common';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { DataRetentionService } from './data-retention.service';
import { R2Service } from '../storage/r2.service';

@Module({
  controllers: [AccountsController],
  providers: [AccountsService, DataRetentionService, R2Service],
})
export class AccountsModule {}
