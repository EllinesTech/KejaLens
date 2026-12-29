import { Injectable, Logger } from '@nestjs/common';
import { spawn } from 'child_process';
import { v4 as uuidv4 } from 'uuid';
import { PrismaService } from '../database/prisma.service';
import { NotificationService } from '../notifications/notification.service';
import { AuditService } from '../common/audit.service';
import { DriveClient, FolderIds } from './drive.client';
import { encryptBuffer, decryptBuffer, sha256Hex } from './crypto.util';
import { env } from '../config/env';
import { readDocument } from '../storage/document-store';
import { BackupCategory, BackupTrigger, BackupStatus } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

/** DocumentKind values that are always treated as private. */
const PRIVATE_DOC_KINDS = [
  'NATIONAL_ID',
  'PASSPORT',
  'TITLE_DEED',
  'LAND_SALE_AGREEMENT',
  'POWER_OF_ATTORNEY',
  'AGENCY_LICENSE',
  'EARB_CERTIFICATE',
] as const;

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly drive: DriveClient,
    private readonly notifications: NotificationService,
    private readonly audit: AuditService,
  ) {}

  // ---------------------------------------------------------------------------
  // Public backup methods
  // ---------------------------------------------------------------------------

  async backupDatabase(
    triggeredBy: BackupTrigger,
    triggeredByUserId?: string,
  ): Promise<string> {
    const run = await this.prisma.backupRun.create({
      data: { category: BackupCategory.DATABASE, status: BackupStatus.RUNNING, triggeredBy, triggeredByUserId },
    });

    try {
      const dumpBuffer = await this.pgDump();
      const checksum = sha256Hex(dumpBuffer);
      const encrypted = encryptBuffer(dumpBuffer, env.BACKUP_ENCRYPTION_KEY);
      const folderIds = await this.getFolderIds();
      const filename = `db_${new Date().toISOString().replace(/[:.]/g, '-')}.pgdump.enc`;
      const driveFileId = await this.drive.uploadFile({
        name: filename,
        content: encrypted,
        mimeType: 'application/octet-stream',
        parentId: folderIds.database,
      });

      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: {
          status: BackupStatus.SUCCESS,
          finishedAt: new Date(),
          sizeBytes: BigInt(encrypted.byteLength),
          checksumSha256: checksum,
          driveFileId,
          errorMessage:
            'WAL archiving: Supabase-managed PostgreSQL does not expose WAL replication slots to application users. Using daily pg_dump instead.',
        },
      });

      await this.writeManifest(run.id, {
        category: 'DATABASE',
        timestamp: new Date().toISOString(),
        driveFileId,
        checksumSha256Plaintext: checksum,
        sizeBytes: encrypted.byteLength,
      }, folderIds.logs);

      return run.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: { status: BackupStatus.FAILED, finishedAt: new Date(), errorMessage: msg },
      });
      await this.notifyBackupFailure('DATABASE', msg);
      return run.id;
    }
  }

  async backupMedia(
    triggeredBy: BackupTrigger,
    triggeredByUserId?: string,
  ): Promise<string> {
    const run = await this.prisma.backupRun.create({
      data: { category: BackupCategory.MEDIA, status: BackupStatus.RUNNING, triggeredBy, triggeredByUserId },
    });

    try {
      const folderIds = await this.getFolderIds();
      // Only ClamAV-CLEAN media is backed up: infected or still-unscanned
      // objects must never land in the encrypted Drive MEDIA folder.
      const images = await this.prisma.listingImage.findMany({
        where: { scanStatus: 'CLEAN' as never },
        select: { storageKey: true, sha256: true, mimeType: true },
      });

      let uploadedCount = 0;
      let totalBytes = 0;

      for (const img of images) {
        if (!img.storageKey || !img.sha256) continue;
        const existing = await this.prisma.backupFileRecord.findUnique({
          where: { storageKey: img.storageKey },
        });
        if (existing && existing.checksumSha256 === img.sha256) continue;

        try {
          const bytes = await this.fetchR2Object(img.storageKey);
          const filename = path.basename(img.storageKey);
          const driveFileId = await this.drive.uploadFile({
            name: filename,
            content: bytes,
            mimeType: img.mimeType,
            parentId: folderIds.media,
          });
          await this.prisma.backupFileRecord.upsert({
            where: { storageKey: img.storageKey },
            create: { storageKey: img.storageKey, checksumSha256: img.sha256, driveFileId },
            update: { checksumSha256: img.sha256, driveFileId, lastBackedUpAt: new Date() },
          });
          uploadedCount++;
          totalBytes += bytes.byteLength;
        } catch (fileErr) {
          this.logger.warn(`Skipping media file ${img.storageKey}: ${fileErr}`);
        }
      }

      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: {
          status: BackupStatus.SUCCESS,
          finishedAt: new Date(),
          fileCount: uploadedCount,
          sizeBytes: BigInt(totalBytes),
        },
      });

      await this.writeManifest(run.id, {
        category: 'MEDIA',
        timestamp: new Date().toISOString(),
        uploadedCount,
        totalBytes,
      }, folderIds.logs);

      return run.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: { status: BackupStatus.FAILED, finishedAt: new Date(), errorMessage: msg },
      });
      await this.notifyBackupFailure('MEDIA', msg);
      return run.id;
    }
  }

  async backupPrivateDocs(
    triggeredBy: BackupTrigger,
    triggeredByUserId?: string,
  ): Promise<string> {
    const run = await this.prisma.backupRun.create({
      data: { category: BackupCategory.PRIVATE_DOCS, status: BackupStatus.RUNNING, triggeredBy, triggeredByUserId },
    });

    try {
      const folderIds = await this.getFolderIds();
      const docs = await this.prisma.verificationDocument.findMany({
        where: { kind: { in: PRIVATE_DOC_KINDS as unknown as never[] }, deletedAt: null },
        select: { storageKey: true, sha256: true, mimeType: true },
      });

      let uploadedCount = 0;
      let totalBytes = 0;

      for (const doc of docs) {
        if (!doc.storageKey || !doc.sha256) continue;
        const existing = await this.prisma.backupFileRecord.findUnique({
          where: { storageKey: doc.storageKey },
        });
        if (existing && existing.checksumSha256 === doc.sha256) continue;

        try {
          const plaintext = await readDocument(doc.storageKey);
          const encrypted = encryptBuffer(plaintext, env.BACKUP_ENCRYPTION_KEY);
          const driveName = `${uuidv4()}.enc`;
          const driveFileId = await this.drive.uploadFile({
            name: driveName,
            content: encrypted,
            mimeType: 'application/octet-stream',
            parentId: folderIds.privateDocs,
          });
          await this.prisma.backupFileRecord.upsert({
            where: { storageKey: doc.storageKey },
            create: { storageKey: doc.storageKey, checksumSha256: doc.sha256, driveFileId },
            update: { checksumSha256: doc.sha256, driveFileId, lastBackedUpAt: new Date() },
          });
          uploadedCount++;
          totalBytes += encrypted.byteLength;
        } catch (fileErr) {
          this.logger.warn(`Skipping private doc ${doc.storageKey}: ${fileErr}`);
        }
      }

      // Also back up payment screenshots stored under private/payments/... keys.
      // Legacy `payments/...` keys (pre-Phase-2 filesystem keys) are skipped when
      // the filesystem read fails; a warning is logged and the loop continues.
      const payments = await this.prisma.payment.findMany({
        where: { screenshotKey: { not: null } },
        select: { id: true, screenshotKey: true },
      });

      for (const payment of payments) {
        const key = payment.screenshotKey;
        if (!key) continue;

        const existing = await this.prisma.backupFileRecord.findUnique({
          where: { storageKey: key },
        });
        if (existing) continue; // already backed up

        try {
          const plaintext = await readDocument(key);
          const encrypted = encryptBuffer(plaintext, env.BACKUP_ENCRYPTION_KEY);
          const driveName = `${uuidv4()}.enc`;
          const driveFileId = await this.drive.uploadFile({
            name: driveName,
            content: encrypted,
            mimeType: 'application/octet-stream',
            parentId: folderIds.privateDocs,
          });
          await this.prisma.backupFileRecord.upsert({
            where: { storageKey: key },
            create: { storageKey: key, checksumSha256: '', driveFileId },
            update: { driveFileId, lastBackedUpAt: new Date() },
          });
          uploadedCount++;
          totalBytes += encrypted.byteLength;
        } catch (fileErr) {
          this.logger.warn(`Skipping payment screenshot ${key}: ${fileErr}`);
        }
      }

      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: {
          status: BackupStatus.SUCCESS,
          finishedAt: new Date(),
          fileCount: uploadedCount,
          sizeBytes: BigInt(totalBytes),
        },
      });

      await this.writeManifest(run.id, {
        category: 'PRIVATE_DOCS',
        timestamp: new Date().toISOString(),
        uploadedCount,
        totalBytes,
      }, folderIds.logs);

      return run.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: { status: BackupStatus.FAILED, finishedAt: new Date(), errorMessage: msg },
      });
      await this.notifyBackupFailure('PRIVATE_DOCS', msg);
      return run.id;
    }
  }

  async backupConfig(
    triggeredBy: BackupTrigger,
    triggeredByUserId?: string,
  ): Promise<string> {
    const run = await this.prisma.backupRun.create({
      data: { category: BackupCategory.CONFIG, status: BackupStatus.RUNNING, triggeredBy, triggeredByUserId },
    });

    try {
      const folderIds = await this.getFolderIds();
      const [configs, notifSettings] = await Promise.all([
        this.prisma.backupConfig.findMany(),
        this.prisma.backupNotificationSettings.findFirst(),
      ]);

      const migrationsDir = path.join(process.cwd(), 'database', 'migrations');
      let migrationNames: string[] = [];
      try {
        migrationNames = fs.readdirSync(migrationsDir).filter((n) => !n.endsWith('.toml'));
      } catch {
        migrationNames = [];
      }

      const manifest = {
        generatedAt: new Date().toISOString(),
        migrationNames,
        backupConfigs: configs,
        notificationSettings: notifSettings,
      };

      const json = JSON.stringify(manifest, null, 2);
      const buffer = Buffer.from(json, 'utf8');
      const filename = `config_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const driveFileId = await this.drive.uploadFile({
        name: filename,
        content: buffer,
        mimeType: 'application/json',
        parentId: folderIds.config,
      });

      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: {
          status: BackupStatus.SUCCESS,
          finishedAt: new Date(),
          sizeBytes: BigInt(buffer.byteLength),
          driveFileId,
        },
      });

      await this.writeManifest(run.id, {
        category: 'CONFIG',
        timestamp: new Date().toISOString(),
        driveFileId,
        sizeBytes: buffer.byteLength,
      }, folderIds.logs);

      return run.id;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      await this.prisma.backupRun.update({
        where: { id: run.id },
        data: { status: BackupStatus.FAILED, finishedAt: new Date(), errorMessage: msg },
      });
      await this.notifyBackupFailure('CONFIG', msg);
      return run.id;
    }
  }

  async runAllBackups(
    triggeredBy: BackupTrigger,
    triggeredByUserId?: string,
  ): Promise<string[]> {
    const ids: string[] = [];
    for (const fn of [
      () => this.backupDatabase(triggeredBy, triggeredByUserId),
      () => this.backupMedia(triggeredBy, triggeredByUserId),
      () => this.backupPrivateDocs(triggeredBy, triggeredByUserId),
      () => this.backupConfig(triggeredBy, triggeredByUserId),
    ]) {
      try {
        ids.push(await fn());
      } catch (err) {
        this.logger.error('Backup step failed in runAllBackups', err);
      }
    }
    return ids;
  }

  async verifyBackupIntegrity(runId: string): Promise<boolean> {
    const run = await this.prisma.backupRun.findUnique({ where: { id: runId } });
    if (!run) return false;

    if (run.category === BackupCategory.DATABASE) {
      if (!run.driveFileId || !run.checksumSha256) return false;
      try {
        const encrypted = await this.drive.downloadFile(run.driveFileId);
        const decrypted = decryptBuffer(encrypted, env.BACKUP_ENCRYPTION_KEY);
        const computedChecksum = sha256Hex(decrypted);
        const matches = computedChecksum === run.checksumSha256;
        if (!matches) {
          await this.prisma.backupRun.update({
            where: { id: runId },
            data: { errorMessage: `Integrity check FAILED: expected ${run.checksumSha256}, got ${computedChecksum}` },
          });
        }
        return matches;
      } catch (err) {
        await this.prisma.backupRun.update({
          where: { id: runId },
          data: { errorMessage: `Integrity check error: ${err instanceof Error ? err.message : String(err)}` },
        });
        return false;
      }
    }

    // For non-DB categories: verify Drive file IDs in BackupFileRecord still accessible
    const records = await this.prisma.backupFileRecord.findMany({
      where: {
        // All records updated since this run started
        lastBackedUpAt: { gte: run.startedAt },
      },
    });
    const checks = await Promise.all(records.map((r) => this.drive.verifyOwnership(r.driveFileId)));
    return checks.every(Boolean);
  }

  async applyRetentionPolicy(): Promise<void> {
    const configs = await this.prisma.backupConfig.findMany();
    for (const config of configs) {
      if (!config.retentionDays) continue;
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - config.retentionDays);

      const oldRuns = await this.prisma.backupRun.findMany({
        where: {
          category: config.category,
          status: BackupStatus.SUCCESS,
          startedAt: { lt: cutoff },
        },
      });

      for (const run of oldRuns) {
        if (run.driveFileId) {
          try {
            await this.drive.deleteFile(run.driveFileId);
          } catch (err) {
            this.logger.warn(`Could not delete Drive file ${run.driveFileId}: ${err}`);
          }
        }
        await this.prisma.backupRun.delete({ where: { id: run.id } });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async getFolderIds(): Promise<FolderIds> {
    const rootId = env.BACKUP_DRIVE_FOLDER_ID;
    if (!rootId) throw new Error('BACKUP_DRIVE_FOLDER_ID is not configured');
    return this.drive.ensureDirectoryStructure(rootId);
  }

  private async writeManifest(
    runId: string,
    data: Record<string, unknown>,
    logsFolderId: string,
  ): Promise<void> {
    const json = JSON.stringify(data, null, 2);
    const filename = `manifest_${runId}.json`;
    let driveFileId: string | undefined;
    try {
      driveFileId = await this.drive.uploadFile({
        name: filename,
        content: Buffer.from(json, 'utf8'),
        mimeType: 'application/json',
        parentId: logsFolderId,
      });
    } catch (err) {
      this.logger.warn(`Failed to upload manifest to Drive: ${err}`);
    }
    await this.prisma.backupManifest.upsert({
      where: { runId },
      create: { runId, manifestJson: json, driveFileId },
      update: { manifestJson: json, driveFileId },
    });
  }

  private async notifyBackupFailure(category: string, errorMessage: string): Promise<void> {
    try {
      const settings = await this.prisma.backupNotificationSettings.findFirst();
      if (!settings?.notifyOnFailure) return;

      const superAdmins = await this.prisma.user.findMany({
        where: { role: 'SUPER_ADMIN' },
        select: { id: true },
      });

      for (const admin of superAdmins) {
        await this.notifications.dispatch({
          userId: admin.id,
          event: 'BACKUP_FAILURE',
          subject: `KejaLens Backup Failed — ${category}`,
          body: `The ${category} backup failed with the following error:\n\n${errorMessage}`,
          channels: ['IN_APP', 'EMAIL'],
        });
      }
    } catch (notifyErr) {
      this.logger.error('Failed to send backup failure notification', notifyErr);
    }
  }

  private pgDump(): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const databaseUrl = process.env.DATABASE_URL;
      if (!databaseUrl) return reject(new Error('DATABASE_URL is not set'));

      const chunks: Buffer[] = [];
      const proc = spawn('pg_dump', [databaseUrl, '--no-password'], {
        env: { ...process.env },
      });

      proc.stdout.on('data', (chunk: Buffer) => chunks.push(chunk));
      proc.stderr.on('data', (data: Buffer) => {
        this.logger.debug(`pg_dump stderr: ${data.toString()}`);
      });
      proc.on('close', (code) => {
        if (code !== 0) return reject(new Error(`pg_dump exited with code ${code}`));
        resolve(Buffer.concat(chunks));
      });
      proc.on('error', reject);
    });
  }

  private async fetchR2Object(storageKey: string): Promise<Buffer> {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;

    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
      throw new Error('R2 credentials not fully configured for backup');
    }

    const { S3Client, GetObjectCommand } = await import('@aws-sdk/client-s3');
    const client = new S3Client({
      region: 'auto',
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });
    const cmd = new GetObjectCommand({ Bucket: bucket, Key: storageKey });
    const response = await client.send(cmd);
    const stream = response.Body as NodeJS.ReadableStream;
    const chunks: Buffer[] = [];
    for await (const chunk of stream) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as unknown as Uint8Array));
    }
    return Buffer.concat(chunks);
  }
}
