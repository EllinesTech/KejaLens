// Set env vars before any module-level code that reads them
process.env.BACKUP_ENCRYPTION_KEY = '0'.repeat(64);
process.env.DATABASE_URL = 'postgresql://localhost/test';
process.env.MEILISEARCH_HOST = 'http://localhost:7700';
process.env.MEILISEARCH_MASTER_KEY = 'test_master_key';

jest.mock('../config/env', () => ({
  env: {
    BACKUP_ENCRYPTION_KEY: '0'.repeat(64),
  },
  getEnv: () => ({
    BACKUP_ENCRYPTION_KEY: '0'.repeat(64),
  }),
}));

import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { RestoreService } from './restore.service';
import { BackupStatus } from '@prisma/client';

const HEX_KEY = '0'.repeat(64);

const mockPrisma = {
  restoreConfirmation: {
    create: jest.fn(),
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  backupRun: {
    findUnique: jest.fn(),
  },
};

const mockDrive = {
  downloadFile: jest.fn(),
};

const mockBackup = {
  verifyBackupIntegrity: jest.fn(),
};

const mockAudit = { log: jest.fn() };

function makeService() {
  return new RestoreService(
    mockPrisma as never,
    mockDrive as never,
    mockBackup as never,
    mockAudit as never,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('RestoreService', () => {
  describe('generateConfirmationToken', () => {
    it('creates a RestoreConfirmation row and returns a token', async () => {
      const svc = makeService();
      mockPrisma.restoreConfirmation.create.mockResolvedValue({});
      const token = await svc.generateConfirmationToken('admin-1', 'run-1');
      expect(typeof token).toBe('string');
      expect(token).toHaveLength(64); // 32 bytes hex
      expect(mockPrisma.restoreConfirmation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ adminId: 'admin-1', runId: 'run-1' }),
        }),
      );
    });
  });

  describe('initiateRestore', () => {
    it('rejects if the BackupRun is not SUCCESS', async () => {
      const svc = makeService();
      mockPrisma.backupRun.findUnique.mockResolvedValue({
        id: 'run-1',
        status: BackupStatus.FAILED,
      });
      await expect(
        svc.initiateRestore({ adminId: 'a', runId: 'run-1', confirmationToken: 'tok', targetEnv: 'STAGING' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects with expired token', async () => {
      const svc = makeService();
      mockPrisma.backupRun.findUnique.mockResolvedValue({ id: 'run-1', status: BackupStatus.SUCCESS, driveFileId: 'fid' });
      // findFirst returns a record but it's expired
      mockPrisma.restoreConfirmation.findFirst.mockResolvedValue({
        id: 'confirm-1',
        expiresAt: new Date(Date.now() - 1000), // expired
      });
      await expect(
        svc.initiateRestore({ adminId: 'a', runId: 'run-1', confirmationToken: 'tok', targetEnv: 'STAGING' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('rejects if integrity check fails', async () => {
      const svc = makeService();
      mockPrisma.backupRun.findUnique.mockResolvedValue({ id: 'run-1', status: BackupStatus.SUCCESS, driveFileId: 'fid' });
      mockPrisma.restoreConfirmation.findFirst.mockResolvedValue({
        id: 'confirm-1',
        expiresAt: new Date(Date.now() + 60000),
      });
      mockPrisma.restoreConfirmation.update.mockResolvedValue({});
      mockBackup.verifyBackupIntegrity.mockResolvedValue(false);

      await expect(
        svc.initiateRestore({ adminId: 'a', runId: 'run-1', confirmationToken: 'tok', targetEnv: 'STAGING' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });

    it('writes an audit event on success', async () => {
      const svc = makeService();
      const { encryptBuffer } = require('./crypto.util') as typeof import('./crypto.util');
      const encrypted = encryptBuffer(Buffer.from('dump content'), HEX_KEY);

      mockPrisma.backupRun.findUnique.mockResolvedValue({
        id: 'run-ok',
        status: BackupStatus.SUCCESS,
        driveFileId: 'fid-ok',
      });
      mockPrisma.restoreConfirmation.findFirst.mockResolvedValue({
        id: 'confirm-ok',
        expiresAt: new Date(Date.now() + 60000),
      });
      mockPrisma.restoreConfirmation.update.mockResolvedValue({});
      mockBackup.verifyBackupIntegrity.mockResolvedValue(true);
      mockDrive.downloadFile.mockResolvedValue(encrypted);

      await svc.initiateRestore({
        adminId: 'admin-ok',
        runId: 'run-ok',
        confirmationToken: 'valid-token',
        targetEnv: 'STAGING',
      });

      expect(mockAudit.log).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'BACKUP_RESTORE_INITIATED' }),
      );
    });
  });

  describe('approveProductionRestore', () => {
    it('rejects if both admins are the same user', async () => {
      const svc = makeService();
      await expect(
        svc.approveProductionRestore('admin-1', 'run-1', 'admin-1', 'token'),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
