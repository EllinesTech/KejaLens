import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { BackupService } from './backup.service';
import { BackupCategory, BackupTrigger } from '@prisma/client';

@Injectable()
export class BackupScheduler {
  private readonly logger = new Logger(BackupScheduler.name);

  constructor(
    private readonly backup: BackupService,
    private readonly prisma: PrismaService,
  ) {}

  /** Daily backup at 02:00 UTC. */
  @Cron('0 2 * * *', { timeZone: 'UTC' })
  async runDailyBackups(): Promise<void> {
    this.logger.log('Starting scheduled daily backups');

    const configs = await this.prisma.backupConfig.findMany();
    const configMap = new Map(configs.map((c) => [c.category, c]));

    const tasks: Array<[BackupCategory, () => Promise<string>]> = [
      [BackupCategory.DATABASE, () => this.backup.backupDatabase(BackupTrigger.SCHEDULER)],
      [BackupCategory.MEDIA, () => this.backup.backupMedia(BackupTrigger.SCHEDULER)],
      [BackupCategory.PRIVATE_DOCS, () => this.backup.backupPrivateDocs(BackupTrigger.SCHEDULER)],
      [BackupCategory.CONFIG, () => this.backup.backupConfig(BackupTrigger.SCHEDULER)],
    ];

    for (const [category, run] of tasks) {
      const config = configMap.get(category);
      if (config && !config.enabled) {
        this.logger.log(`Skipping ${category} backup (disabled in config)`);
        continue;
      }
      try {
        const runId = await run();
        this.logger.log(`${category} backup completed: runId=${runId}`);
        try {
          await this.backup.verifyBackupIntegrity(runId);
        } catch (verifyErr) {
          this.logger.warn(`Integrity check failed for runId=${runId}: ${verifyErr}`);
        }
      } catch (err) {
        this.logger.error(`${category} backup failed in scheduler`, err);
      }
    }

    try {
      await this.backup.applyRetentionPolicy();
    } catch (err) {
      this.logger.error('Retention policy application failed', err);
    }

    this.logger.log('Scheduled daily backups complete');
  }
}
