import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { DriveClient } from './drive.client';
import { BackupService } from './backup.service';
import { BackupScheduler } from './backup.scheduler';
import { RestoreService } from './restore.service';
import { BackupController } from './backup.controller';
import { AuditService } from '../common/audit.service';

@Module({
  imports: [DatabaseModule],
  controllers: [BackupController],
  providers: [DriveClient, BackupService, BackupScheduler, RestoreService, AuditService],
  exports: [BackupService],
})
export class BackupModule {}
