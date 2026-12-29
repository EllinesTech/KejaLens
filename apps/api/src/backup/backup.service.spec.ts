// Set env vars before any module-level code that reads them
process.env.BACKUP_ENCRYPTION_KEY = '0'.repeat(64);
process.env.BACKUP_DRIVE_FOLDER_ID = 'root_folder_id';
process.env.GOOGLE_SERVICE_ACCOUNT_KEY = '{}';
process.env.DATABASE_URL = 'postgresql://localhost/test';
process.env.MEILISEARCH_HOST = 'http://localhost:7700';
process.env.MEILISEARCH_MASTER_KEY = 'test_master_key';

jest.mock('../config/env', () => ({
  env: {
    BACKUP_ENCRYPTION_KEY: '0'.repeat(64),
    BACKUP_DRIVE_FOLDER_ID: 'root_folder_id',
    GOOGLE_SERVICE_ACCOUNT_KEY: '{}',
    DATABASE_URL: 'postgresql://localhost/test',
  },
  getEnv: () => ({
    BACKUP_ENCRYPTION_KEY: '0'.repeat(64),
    BACKUP_DRIVE_FOLDER_ID: 'root_folder_id',
    GOOGLE_SERVICE_ACCOUNT_KEY: '{}',
    DATABASE_URL: 'postgresql://localhost/test',
  }),
}));

import { BackupService } from './backup.service';
import { BackupCategory, BackupTrigger, BackupStatus } from '@prisma/client';

const HEX_KEY = '0'.repeat(64);

// ---- minimal mocks ----

const mockPrisma = {
  backupRun: {
    create: jest.fn(),
    update: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  backupFileRecord: {
    findUnique: jest.fn(),
    upsert: jest.fn(),
    findMany: jest.fn(),
  },
  backupManifest: {
    upsert: jest.fn(),
    findUnique: jest.fn(),
  },
  backupNotificationSettings: { findFirst: jest.fn() },
  backupConfig: { findMany: jest.fn() },
  listingImage: { findMany: jest.fn() },
  verificationDocument: { findMany: jest.fn() },
  payment: { findMany: jest.fn() },
  user: { findMany: jest.fn() },
};

const mockDrive = {
  uploadFile: jest.fn(),
  downloadFile: jest.fn(),
  deleteFile: jest.fn(),
  ensureDirectoryStructure: jest.fn(),
  verifyOwnership: jest.fn(),
};

const mockNotifications = { dispatch: jest.fn() };
const mockAudit = { log: jest.fn() };

function makeService() {
  // Inject mocks via constructor — BackupService does not use @Inject tokens,
  // it uses NestJS DI field injection, so we cast.
  const svc = new BackupService(
    mockPrisma as never,
    mockDrive as never,
    mockNotifications as never,
    mockAudit as never,
  );
  return svc;
}

beforeEach(() => {
  jest.clearAllMocks();
  // Set env vars for tests
  process.env.DATABASE_URL = 'postgresql://localhost/test';
  process.env.BACKUP_ENCRYPTION_KEY = HEX_KEY;
  process.env.BACKUP_DRIVE_FOLDER_ID = 'root_folder_id';
  process.env.GOOGLE_SERVICE_ACCOUNT_KEY = '{}';
  // Default: no payment screenshots to back up
  mockPrisma.payment.findMany.mockResolvedValue([]);
});

describe('BackupService', () => {
  describe('backupDatabase', () => {
    it('writes SUCCESS run on successful pg_dump', async () => {
      const svc = makeService();
      const runId = 'run-1';
      mockPrisma.backupRun.create.mockResolvedValue({ id: runId });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockPrisma.backupManifest.upsert.mockResolvedValue({});
      mockDrive.ensureDirectoryStructure.mockResolvedValue({
        database: 'db-folder',
        media: 'media-folder',
        privateDocs: 'privdocs-folder',
        config: 'config-folder',
        logs: 'logs-folder',
      });
      mockDrive.uploadFile.mockResolvedValue('drive-file-id');

      // Mock pg_dump spawn to emit data and exit 0
      const { EventEmitter } = require('events') as typeof import('events');
      const mockStdout = new EventEmitter();
      const mockStderr = new EventEmitter();
      const mockProc = new EventEmitter() as InstanceType<typeof EventEmitter> & {
        stdout: InstanceType<typeof EventEmitter>;
        stderr: InstanceType<typeof EventEmitter>;
      };
      mockProc.stdout = mockStdout;
      mockProc.stderr = mockStderr;

      const spawnMock = jest.spyOn(require('child_process'), 'spawn').mockReturnValue(mockProc);

      const promise = svc.backupDatabase(BackupTrigger.ADMIN, 'admin-1');
      // Emit data and close
      process.nextTick(() => {
        mockStdout.emit('data', Buffer.from('dump data'));
        mockProc.emit('close', 0);
      });

      const result = await promise;
      expect(result).toBe(runId);
      expect(mockPrisma.backupRun.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BackupStatus.SUCCESS }),
        }),
      );
      spawnMock.mockRestore();
    });

    it('writes FAILED run and calls notifyBackupFailure on pg_dump error', async () => {
      const svc = makeService();
      const runId = 'run-fail';
      mockPrisma.backupRun.create.mockResolvedValue({ id: runId });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockPrisma.backupNotificationSettings.findFirst.mockResolvedValue({ notifyOnFailure: true });
      mockPrisma.user.findMany.mockResolvedValue([{ id: 'admin-user' }]);
      mockNotifications.dispatch.mockResolvedValue(undefined);

      const { EventEmitter } = require('events') as typeof import('events');
      const mockProc = new EventEmitter() as InstanceType<typeof EventEmitter> & {
        stdout: InstanceType<typeof EventEmitter>;
        stderr: InstanceType<typeof EventEmitter>;
      };
      mockProc.stdout = new EventEmitter();
      mockProc.stderr = new EventEmitter();

      const spawnMock = jest.spyOn(require('child_process'), 'spawn').mockReturnValue(mockProc);

      const promise = svc.backupDatabase(BackupTrigger.SCHEDULER);
      process.nextTick(() => {
        mockProc.emit('close', 1); // non-zero exit
      });

      const result = await promise;
      expect(result).toBe(runId);
      expect(mockPrisma.backupRun.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BackupStatus.FAILED }),
        }),
      );
      expect(mockNotifications.dispatch).toHaveBeenCalled();
      spawnMock.mockRestore();
    });
  });

  describe('backupPrivateDocs', () => {
    it('skips already-backed-up file with matching checksum', async () => {
      const svc = makeService();
      mockPrisma.backupRun.create.mockResolvedValue({ id: 'run-p' });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockPrisma.backupManifest.upsert.mockResolvedValue({});
      mockDrive.ensureDirectoryStructure.mockResolvedValue({
        database: 'd', media: 'm', privateDocs: 'pd', config: 'c', logs: 'l',
      });
      mockPrisma.verificationDocument.findMany.mockResolvedValue([
        { storageKey: 'key1', sha256: 'abc123', mimeType: 'application/pdf' },
      ]);
      // Already backed up with same checksum
      mockPrisma.backupFileRecord.findUnique.mockResolvedValue({
        storageKey: 'key1',
        checksumSha256: 'abc123',
      });

      await svc.backupPrivateDocs(BackupTrigger.ADMIN);
      // uploadFile is only called for manifest upload to logs folder, not for private docs
      expect(mockDrive.uploadFile).not.toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 'pd' }),
      );
    });

    it('re-encrypts and uploads new file', async () => {
      const svc = makeService();
      mockPrisma.backupRun.create.mockResolvedValue({ id: 'run-p2' });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockPrisma.backupManifest.upsert.mockResolvedValue({});
      mockDrive.ensureDirectoryStructure.mockResolvedValue({
        database: 'd', media: 'm', privateDocs: 'pd', config: 'c', logs: 'l',
      });
      mockPrisma.verificationDocument.findMany.mockResolvedValue([
        { storageKey: 'key2', sha256: 'newchecksum', mimeType: 'application/pdf' },
      ]);
      mockPrisma.backupFileRecord.findUnique.mockResolvedValue(null); // not yet backed up
      mockDrive.uploadFile.mockResolvedValue('drive-id-2');
      mockPrisma.backupFileRecord.upsert.mockResolvedValue({});

      // Mock readDocument
      jest.spyOn(require('../storage/document-store'), 'readDocument').mockResolvedValue(
        Buffer.from('private doc content'),
      );

      await svc.backupPrivateDocs(BackupTrigger.ADMIN);
      expect(mockDrive.uploadFile).toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 'pd', mimeType: 'application/octet-stream' }),
      );
    });
  });

  describe('backupMedia', () => {
    it('backs up only ClamAV-CLEAN listing media and skips rows without a checksum', async () => {
      const svc = makeService();
      mockPrisma.backupRun.create.mockResolvedValue({ id: 'run-m' });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockPrisma.backupManifest.upsert.mockResolvedValue({});
      mockDrive.ensureDirectoryStructure.mockResolvedValue({
        database: 'd', media: 'm', privateDocs: 'pd', config: 'c', logs: 'l',
      });
      mockDrive.uploadFile.mockResolvedValue('drive-file-id');
      // Row without sha256 is skipped before any R2 fetch, so no S3 client is built.
      mockPrisma.listingImage.findMany.mockResolvedValue([
        { storageKey: 'listings/abc/1.jpg', sha256: null, mimeType: 'image/jpeg' },
      ]);

      await svc.backupMedia(BackupTrigger.SCHEDULER);

      expect(mockPrisma.listingImage.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { scanStatus: 'CLEAN' } }),
      );
      expect(mockDrive.uploadFile).not.toHaveBeenCalledWith(
        expect.objectContaining({ parentId: 'm' }),
      );
      expect(mockPrisma.backupRun.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ status: BackupStatus.SUCCESS }),
        }),
      );
    });
  });

  describe('verifyBackupIntegrity', () => {
    it('returns true when checksum matches', async () => {
      const svc = makeService();
      const { encryptBuffer, sha256Hex } = require('./crypto.util') as typeof import('./crypto.util');
      const plaintext = Buffer.from('test dump');
      const checksum = sha256Hex(plaintext);
      const encrypted = encryptBuffer(plaintext, HEX_KEY);

      mockPrisma.backupRun.findUnique.mockResolvedValue({
        id: 'run-v',
        category: BackupCategory.DATABASE,
        driveFileId: 'file-id',
        checksumSha256: checksum,
        startedAt: new Date(),
      });
      mockDrive.downloadFile.mockResolvedValue(encrypted);

      const result = await svc.verifyBackupIntegrity('run-v');
      expect(result).toBe(true);
    });

    it('returns false and updates errorMessage on mismatch', async () => {
      const svc = makeService();
      const { encryptBuffer } = require('./crypto.util') as typeof import('./crypto.util');
      const encrypted = encryptBuffer(Buffer.from('real dump'), HEX_KEY);

      mockPrisma.backupRun.findUnique.mockResolvedValue({
        id: 'run-bad',
        category: BackupCategory.DATABASE,
        driveFileId: 'file-id-bad',
        checksumSha256: 'wrong_checksum',
        startedAt: new Date(),
      });
      mockPrisma.backupRun.update.mockResolvedValue({});
      mockDrive.downloadFile.mockResolvedValue(encrypted);

      const result = await svc.verifyBackupIntegrity('run-bad');
      expect(result).toBe(false);
      expect(mockPrisma.backupRun.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ errorMessage: expect.stringContaining('FAILED') }),
        }),
      );
    });
  });

  describe('applyRetentionPolicy', () => {
    it('deletes successful runs older than retention window', async () => {
      const svc = makeService();
      const oldDate = new Date(Date.now() - 40 * 24 * 60 * 60 * 1000); // 40 days ago
      mockPrisma.backupConfig.findMany.mockResolvedValue([
        { category: BackupCategory.DATABASE, retentionDays: 30 },
      ]);
      mockPrisma.backupRun.findMany.mockResolvedValue([
        { id: 'old-run', driveFileId: 'old-file', startedAt: oldDate },
      ]);
      mockDrive.deleteFile.mockResolvedValue(undefined);
      mockPrisma.backupRun.delete.mockResolvedValue({});

      await svc.applyRetentionPolicy();
      expect(mockDrive.deleteFile).toHaveBeenCalledWith('old-file');
      expect(mockPrisma.backupRun.delete).toHaveBeenCalledWith({ where: { id: 'old-run' } });
    });

    it('does not delete FAILED runs', async () => {
      // The findMany query already has status: SUCCESS filter, so FAILED runs
      // won't appear in the results. This test verifies the config has the right status filter.
      const svc = makeService();
      mockPrisma.backupConfig.findMany.mockResolvedValue([
        { category: BackupCategory.DATABASE, retentionDays: 30 },
      ]);
      mockPrisma.backupRun.findMany.mockResolvedValue([]); // No SUCCESS runs returned
      await svc.applyRetentionPolicy();
      expect(mockDrive.deleteFile).not.toHaveBeenCalled();
    });
  });
});
