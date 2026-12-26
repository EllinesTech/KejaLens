import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import { DriveClient } from './drive.client';
import { BackupService } from './backup.service';
import { decryptBuffer } from './crypto.util';
import { env } from '../config/env';
import { BackupStatus } from '@prisma/client';

export interface RestoreReport {
  runId: string;
  checksumVerified: boolean;
  dumpSizeBytes: number;
  tempFilePath: string;
  restoredAt: string;
  nextSteps: string;
}

@Injectable()
export class RestoreService {
  private readonly logger = new Logger(RestoreService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly drive: DriveClient,
    private readonly backup: BackupService,
    private readonly audit: AuditService,
  ) {}

  async generateConfirmationToken(adminId: string, runId: string): Promise<string> {
    const token = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await this.prisma.restoreConfirmation.create({
      data: { runId, adminId, tokenHash, expiresAt },
    });

    return token;
  }

  async initiateRestore(opts: {
    adminId: string;
    runId: string;
    confirmationToken: string;
    targetEnv: 'STAGING';
  }): Promise<RestoreReport> {
    const run = await this.prisma.backupRun.findUnique({ where: { id: opts.runId } });
    if (!run) throw new NotFoundException('BackupRun not found');
    if (run.status !== BackupStatus.SUCCESS) {
      throw new ForbiddenException('Can only restore from a successful backup run');
    }

    // Verify confirmation token
    await this.verifyToken(opts.adminId, opts.runId, opts.confirmationToken);

    // Verify backup integrity
    const integrityOk = await this.backup.verifyBackupIntegrity(opts.runId);
    if (!integrityOk) {
      throw new ForbiddenException('Backup integrity check failed — restore aborted');
    }

    if (!run.driveFileId) throw new NotFoundException('BackupRun has no Drive file ID');

    // Download and decrypt
    const encrypted = await this.drive.downloadFile(run.driveFileId);
    const decrypted = decryptBuffer(encrypted, env.BACKUP_ENCRYPTION_KEY);

    const tempFile = path.join(os.tmpdir(), `kejalens_restore_${opts.runId}.sql`);
    fs.writeFileSync(tempFile, decrypted);

    await this.audit.log({
      actorUserId: opts.adminId,
      actorRole: 'SUPER_ADMIN',
      action: 'BACKUP_RESTORE_INITIATED',
      entityType: 'BackupRun',
      entityId: opts.runId,
      detailJson: JSON.stringify({ targetEnv: opts.targetEnv, tempFile }),
    });

    const report: RestoreReport = {
      runId: opts.runId,
      checksumVerified: integrityOk,
      dumpSizeBytes: decrypted.byteLength,
      tempFilePath: tempFile,
      restoredAt: new Date().toISOString(),
      nextSteps: [
        '1. SSH to the STAGING server.',
        `2. Run: psql $STAGING_DATABASE_URL < ${tempFile}`,
        '3. Verify staging data: check user count, listing count, payment records.',
        '4. If satisfied, return to the dashboard and use "Approve Production Restore" with a second SUPER_ADMIN.',
        '5. The temp file will be deleted once you read these instructions.',
      ].join('\n'),
    };

    // Delete temp file after preparing report (operator uses nextSteps)
    try {
      fs.unlinkSync(tempFile);
    } catch {
      this.logger.warn(`Could not delete temp file: ${tempFile}`);
    }

    return report;
  }

  async approveProductionRestore(
    adminId: string,
    runId: string,
    secondAdminId: string,
    secondToken: string,
  ): Promise<void> {
    if (adminId === secondAdminId) {
      throw new ForbiddenException('Two distinct SUPER_ADMIN users are required for production restore approval');
    }

    // Verify second admin's token
    await this.verifyToken(secondAdminId, runId, secondToken);

    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'SUPER_ADMIN',
      action: 'BACKUP_RESTORE_PRODUCTION_APPROVED',
      entityType: 'BackupRun',
      entityId: runId,
      detailJson: JSON.stringify({ secondAdminId }),
    });

    this.logger.log(
      `Production restore approved for runId=${runId} by adminId=${adminId} and secondAdminId=${secondAdminId}. ` +
        'Operator must execute the actual restore manually — see docs/disaster-recovery.md.',
    );
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private async verifyToken(adminId: string, runId: string, token: string): Promise<void> {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const record = await this.prisma.restoreConfirmation.findFirst({
      where: { runId, adminId, tokenHash, usedAt: null },
    });
    if (!record) throw new ForbiddenException('Invalid or unrecognised confirmation token');
    if (record.expiresAt < new Date()) {
      throw new ForbiddenException('Confirmation token has expired');
    }
    // Mark as used
    await this.prisma.restoreConfirmation.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });
  }
}
