/**
 * private-docs.integration.spec.ts
 *
 * Integration tests for the Phase 2 private document storage feature.
 * Covers the full slice of verification upload → R2 routing → DB persistence
 * → signed-URL retrieval → audit logging → soft-delete → hard-delete.
 *
 * Uses the same mocking style as payments.service.spec.ts (jest.mock on
 * external modules, hand-rolled prisma/audit stubs).
 */

import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { PrivateDocsService } from './private-docs.service';
import * as documentStore from '../storage/document-store';
import { scanBuffer } from '../storage/clamav-client';

// ---------------------------------------------------------------------------
// Module mocks (registered before the services are imported above)
// ---------------------------------------------------------------------------

jest.mock('../storage/document-store', () => ({
  writeDocument: jest.fn(),
  readDocument: jest.fn(),
  deleteDocument: jest.fn(),
  documentExists: jest.fn(),
  headDocument: jest.fn(),
  listPrivateDocumentKeys: jest.fn(),
  getPresignedDocumentUrl: jest.fn(),
  getPresignedUploadUrl: jest.fn(),
  DocumentNotFoundError: class DocumentNotFoundError extends Error {
    constructor(key: string) {
      super(`Document not found in storage: ${key}`);
      this.name = 'DocumentNotFoundError';
    }
  },
}));

jest.mock('../storage/clamav-client', () => ({
  scanBuffer: jest.fn(),
}));

// ---------------------------------------------------------------------------
// Typed mock handles
// ---------------------------------------------------------------------------

const writeDocumentMock = documentStore.writeDocument as jest.Mock;
const readDocumentMock = documentStore.readDocument as jest.Mock;
const deleteDocumentMock = documentStore.deleteDocument as jest.Mock;
const documentExistsMock = documentStore.documentExists as jest.Mock;
const headDocumentMock = documentStore.headDocument as jest.Mock;
const getPresignedDocumentUrlMock = documentStore.getPresignedDocumentUrl as jest.Mock;
const getPresignedUploadUrlMock = documentStore.getPresignedUploadUrl as jest.Mock;
const scanBufferMock = scanBuffer as jest.Mock;

// ---------------------------------------------------------------------------
// Prisma & AuditService stubs
// ---------------------------------------------------------------------------

const prismaMock = {
  verificationDocument: {
    create: jest.fn(),
    update: jest.fn(),
    updateMany: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
  },
  documentAccessLog: {
    create: jest.fn(),
  },
};

const auditMock = { log: jest.fn() };

// ---------------------------------------------------------------------------
// File buffer fixtures
// ---------------------------------------------------------------------------

const PDF_MAGIC = Buffer.from('%PDF-1.4\n');
const PDF_BODY = Buffer.alloc(50, 1);
const PDF_BUFFER = Buffer.concat([PDF_MAGIC, PDF_BODY]);

const JPEG_BUFFER = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff]),
  Buffer.alloc(50, 2),
]);

const PNG_BUFFER = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47]),
  Buffer.alloc(50, 3),
]);

const WEBP_BUFFER = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4, 0),
  Buffer.from('WEBP'),
  Buffer.alloc(24, 4),
]);

/** Fake valid document record for retrieval / delete tests. */
function fakeDoc(overrides: Record<string, unknown> = {}) {
  return {
    id: 'doc-1',
    userId: 'user-1',
    kind: 'NATIONAL_ID',
    storageKey: 'private/identity/user-1/1700000000-id.pdf',
    storageBackend: 'R2_PRIVATE',
    mimeType: 'application/pdf',
    status: 'SUBMITTED',
    scanStatus: 'PENDING',
    deletedAt: null,
    supersededAt: null,
    ...overrides,
  };
}

function auditActions(): string[] {
  return auditMock.log.mock.calls.map((c) => c[0].action as string);
}

async function flushSetImmediate(): Promise<void> {
  await new Promise<void>((resolve) => setImmediate(resolve));
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

let service: PrivateDocsService;

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.SIGNED_URL_TTL_SECONDS;

  prismaMock.verificationDocument.findMany.mockResolvedValue([]);
  prismaMock.verificationDocument.create.mockImplementation(
    async (args: { data: Record<string, unknown> }) =>
      fakeDoc({ ...args.data }),
  );
  prismaMock.verificationDocument.findUnique.mockResolvedValue(null);
  writeDocumentMock.mockResolvedValue(undefined);
  scanBufferMock.mockResolvedValue('CLEAN');
  documentExistsMock.mockResolvedValue(true);
  getPresignedDocumentUrlMock.mockResolvedValue('https://r2.signed/get');
  getPresignedUploadUrlMock.mockResolvedValue('https://r2.signed/put');
  readDocumentMock.mockResolvedValue(PDF_BUFFER);

  service = new PrivateDocsService(prismaMock as never, auditMock as never);
});

// ===========================================================================
// 1. Upload — MIME and size validation
// ===========================================================================

describe('Upload — MIME acceptance', () => {
  it.each([
    ['PDF', PDF_BUFFER, 'application/pdf'],
    ['JPEG', JPEG_BUFFER, 'image/jpeg'],
    ['PNG', PNG_BUFFER, 'image/png'],
    ['WebP', WEBP_BUFFER, 'image/webp'],
  ])('accepts a valid %s file and stores it under a private/ key', async (_label, buf, mime) => {
    const result = await service.uploadDocument(
      'user-1',
      { buffer: buf, originalname: 'doc.pdf', mimetype: mime, size: buf.length },
      'NATIONAL_ID',
    );

    expect(result.storageKey).toMatch(/^private\//);
    expect(writeDocumentMock).toHaveBeenCalledTimes(1);
    const [, writtenKey] = writeDocumentMock.mock.calls[0] as [Buffer, string];
    expect(writtenKey).toMatch(/^private\/identity\/user-1\//);

    // DB row gets storageBackend = R2_PRIVATE
    const dbData = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(dbData.storageBackend).toBe('R2_PRIVATE');
    expect(dbData.status).toBe('SUBMITTED');
    expect(dbData.mimeType).toBe(mime);

    // Audit log includes PRIVATE_DOC_UPLOADED
    expect(auditActions()).toContain('PRIVATE_DOC_UPLOADED');

    // Response never includes a signed GET URL
    expect(JSON.stringify(result)).not.toMatch(/https:\/\/r2/);
  });

  it('rejects an invalid MIME type with BadRequestException', async () => {
    await expect(
      service.uploadDocument(
        'user-1',
        { buffer: PDF_BUFFER, originalname: 'x.exe', mimetype: 'application/zip', size: PDF_BUFFER.length },
        'NATIONAL_ID',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(writeDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects a file whose magic bytes disagree with the declared MIME', async () => {
    // Claim PDF but supply JPEG bytes
    await expect(
      service.uploadDocument(
        'user-1',
        { buffer: JPEG_BUFFER, originalname: 'fake.pdf', mimetype: 'application/pdf', size: JPEG_BUFFER.length },
        'NATIONAL_ID',
      ),
    ).rejects.toThrow(BadRequestException);

    expect(writeDocumentMock).not.toHaveBeenCalled();
  });

  it('rejects an oversized file (> 10 MB) with BadRequestException', async () => {
    const oversized = {
      buffer: PDF_BUFFER,
      originalname: 'big.pdf',
      mimetype: 'application/pdf',
      size: 10 * 1024 * 1024 + 1,
    };

    await expect(service.uploadDocument('user-1', oversized, 'NATIONAL_ID')).rejects.toThrow(
      BadRequestException,
    );

    expect(writeDocumentMock).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 2. Upload — unauthenticated is enforced at the controller layer (guarded by
//    SessionGuard).  Here we verify the service level: a missing userId still
//    produces a structurally valid key (the guard would have rejected it first).
// ===========================================================================

describe('Upload — audit trail', () => {
  it('writes PRIVATE_DOC_UPLOADED to the audit log with outcome SUCCESS', async () => {
    await service.uploadDocument(
      'user-1',
      { buffer: PDF_BUFFER, originalname: 'id.pdf', mimetype: 'application/pdf', size: PDF_BUFFER.length },
      'NATIONAL_ID',
    );

    expect(auditMock.log).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'PRIVATE_DOC_UPLOADED',
        actorUserId: 'user-1',
        entityType: 'VerificationDocument',
        detailJson: expect.stringContaining('"SUCCESS"'),
      }),
    );
  });

  it('computes sha256 and persists it in the DB row', async () => {
    await service.uploadDocument(
      'user-1',
      { buffer: PDF_BUFFER, originalname: 'id.pdf', mimetype: 'application/pdf', size: PDF_BUFFER.length },
      'NATIONAL_ID',
    );

    const dbData = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(dbData.sha256).toBe(createHash('sha256').update(PDF_BUFFER).digest('hex'));
  });
});

// ===========================================================================
// 3. Authorised retrieval → signed URL; unauthorised → 403
// ===========================================================================

describe('Retrieval — signed URL issuance', () => {
  it('returns a signed URL to the document owner with TTL ≤ 900 s', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    const result = await service.getSignedDownloadUrl('user-1', ['HUNTER'], 'doc-1');

    expect(result.url).toBe('https://r2.signed/get');
    expect(result.expiresInSeconds).toBeLessThanOrEqual(900);
    expect(result.expiresInSeconds).toBeGreaterThan(0);

    // Audit: download URL issued
    expect(auditActions()).toContain('PRIVATE_DOC_DOWNLOAD_URL_ISSUED');
    // DocumentAccessLog row written
    expect(prismaMock.documentAccessLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          documentId: 'doc-1',
          actorId: 'user-1',
          action: 'DOWNLOAD_URL_ISSUED',
        }),
      }),
    );
  });

  it('allows an ADMIN who is not the owner to retrieve a signed URL', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    const result = await service.getSignedDownloadUrl('admin-1', ['ADMIN'], 'doc-1');

    expect(result.url).toBeDefined();
    expect(auditActions()).toContain('PRIVATE_DOC_DOWNLOAD_URL_ISSUED');
  });

  it('allows a VERIFICATION_OFFICER who is not the owner', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    const result = await service.getSignedDownloadUrl('officer-1', ['VERIFICATION_OFFICER'], 'doc-1');

    expect(result.url).toBeDefined();
  });

  it('denies a non-owner without a privileged role with ForbiddenException', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    await expect(
      service.getSignedDownloadUrl('user-2', ['HUNTER', 'TENANT'], 'doc-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
    // Denial is logged
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
    expect(auditMock.log.mock.calls.at(-1)![0].detailJson).toContain('"DENIED"');
  });

  it('writes an audit entry for every access denial', async () => {
    // Trigger NOT_FOUND denial
    prismaMock.verificationDocument.findUnique.mockResolvedValue(null);

    await expect(
      service.getSignedDownloadUrl('user-1', ['HUNTER'], 'missing-doc'),
    ).rejects.toThrow(NotFoundException);

    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });
});

// ===========================================================================
// 4. Soft delete (supersede) recorded in DB
// ===========================================================================

describe('Soft delete — supersede', () => {
  it('sets supersededAt without deleting the storage object', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    const result = await service.supersede('user-1', ['HUNTER'], 'doc-1');

    expect(result).toEqual({ id: 'doc-1', superseded: true });
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'doc-1' },
        data: expect.objectContaining({ supersededAt: expect.any(Date) }),
      }),
    );
    expect(deleteDocumentMock).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_SUPERSEDED');
  });

  it('records supersededAt for prior documents when a new one is uploaded', async () => {
    prismaMock.verificationDocument.findMany.mockResolvedValue([
      { id: 'doc-old', storageKey: 'private/identity/user-1/old.pdf' },
    ]);

    await service.uploadDocument(
      'user-1',
      { buffer: PDF_BUFFER, originalname: 'new.pdf', mimetype: 'application/pdf', size: PDF_BUFFER.length },
      'NATIONAL_ID',
    );

    expect(prismaMock.verificationDocument.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['doc-old'] } },
        data: expect.objectContaining({ supersededAt: expect.any(Date) }),
      }),
    );
    expect(auditActions()).toContain('PRIVATE_DOC_SUPERSEDED');
    // Old object is never physically deleted
    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });

  it('denies supersede to a non-owner without ADMIN/VERIFICATION_OFFICER', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    await expect(service.supersede('user-2', ['HUNTER'], 'doc-1')).rejects.toThrow(
      ForbiddenException,
    );

    expect(prismaMock.verificationDocument.update).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 5. Admin hard-delete — role-gated
// ===========================================================================

describe('Admin hard-delete', () => {
  it('requires ADMIN role; rejects VERIFICATION_OFFICER with ForbiddenException', async () => {
    await expect(
      service.hardDelete('officer-1', ['VERIFICATION_OFFICER'], 'doc-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(prismaMock.verificationDocument.findUnique).not.toHaveBeenCalled();
    expect(deleteDocumentMock).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });

  it('marks deletedAt and deletes the R2 object for non-legacy keys', async () => {
    deleteDocumentMock.mockResolvedValue(undefined);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    const result = await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(result).toEqual({ id: 'doc-1', deleted: true });
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'doc-1' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
    expect(deleteDocumentMock).toHaveBeenCalledWith(
      'private/identity/user-1/1700000000-id.pdf',
    );
    expect(auditActions()).toContain('PRIVATE_DOC_HARD_DELETED');
  });

  it('never calls deleteDocument for a FILESYSTEM-backed legacy row', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      fakeDoc({
        storageBackend: 'FILESYSTEM',
        storageKey: '0123456789abcdef0123456789abcdef',
      }),
    );

    await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 6. Audit log entries — upload, download, deletion, denial
// ===========================================================================

describe('Audit log completeness', () => {
  it('records PRIVATE_DOC_UPLOADED on successful multipart upload', async () => {
    await service.uploadDocument(
      'user-1',
      { buffer: PDF_BUFFER, originalname: 'id.pdf', mimetype: 'application/pdf', size: PDF_BUFFER.length },
      'NATIONAL_ID',
    );

    expect(auditActions()).toContain('PRIVATE_DOC_UPLOADED');
  });

  it('records PRIVATE_DOC_UPLOAD_URL_ISSUED when issuing a presigned PUT URL', async () => {
    await service.requestUploadUrl('user-1', 'NATIONAL_ID', 'id.pdf', 'application/pdf');

    expect(auditActions()).toContain('PRIVATE_DOC_UPLOAD_URL_ISSUED');
  });

  it('records PRIVATE_DOC_DOWNLOAD_URL_ISSUED on successful signed URL issuance', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    await service.getSignedDownloadUrl('user-1', ['HUNTER'], 'doc-1');

    expect(auditActions()).toContain('PRIVATE_DOC_DOWNLOAD_URL_ISSUED');
  });

  it('records PRIVATE_DOC_HARD_DELETED on admin hard-delete', async () => {
    deleteDocumentMock.mockResolvedValue(undefined);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(auditActions()).toContain('PRIVATE_DOC_HARD_DELETED');
  });

  it('records PRIVATE_DOC_ACCESS_DENIED for every denied retrieval', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());

    await expect(
      service.getSignedDownloadUrl('stranger', ['TENANT'], 'doc-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });

  it('records PRIVATE_DOC_ACCESS_DENIED for a LEGACY_KEY document', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      fakeDoc({
        storageBackend: 'FILESYSTEM',
        storageKey: 'abcd1234abcd1234abcd1234abcd1234',
      }),
    );

    await expect(
      service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1'),
    ).rejects.toThrow(NotFoundException);

    const denials = auditMock.log.mock.calls.filter(
      (c) => c[0].action === 'PRIVATE_DOC_ACCESS_DENIED',
    );
    expect(denials.length).toBeGreaterThan(0);
    expect(denials.at(-1)![0].detailJson).toContain('LEGACY_KEY');
  });
});

// ===========================================================================
// 7. Backward compatibility — FILESYSTEM-backed legacy records
// ===========================================================================

describe('Backward compatibility — legacy FILESYSTEM records', () => {
  it('does not attempt to presign a URL for a FILESYSTEM-backend row', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      fakeDoc({
        storageBackend: 'FILESYSTEM',
        storageKey: 'abcd1234abcd1234abcd1234abcd1234',
      }),
    );

    await expect(
      service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1'),
    ).rejects.toThrow(NotFoundException);

    // getPresignedDocumentUrl must never have been called
    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
    // documentExists must not be called (we reject before that check)
    expect(documentExistsMock).not.toHaveBeenCalled();
  });

  it('does not call deleteDocument for FILESYSTEM-backed rows on hard-delete', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      fakeDoc({
        storageBackend: 'FILESYSTEM',
        storageKey: 'abcd1234abcd1234abcd1234abcd1234',
      }),
    );

    await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 8. Missing storage object → 404, not 500
// ===========================================================================

describe('Missing storage object handling', () => {
  it('returns NotFoundException (not a raw S3 error) when the R2 object is absent', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(fakeDoc());
    documentExistsMock.mockResolvedValue(false);

    await expect(
      service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1'),
    ).rejects.toThrow(NotFoundException);

    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
  });

  it('returns NotFoundException when confirmUpload finds the object missing', async () => {
    headDocumentMock.mockResolvedValue(null);

    await expect(
      service.confirmUpload('user-1', 'private/identity/user-1/1-id.pdf', {}),
    ).rejects.toThrow(NotFoundException);

    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('returns BadRequestException when another user owns the private/ key', async () => {
    await expect(
      service.confirmUpload('user-1', 'private/identity/user-2/1-id.pdf', {}),
    ).rejects.toThrow(BadRequestException);

    expect(headDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 9. Confirm upload — presigned-PUT flow
// ===========================================================================

describe('Confirm upload', () => {
  beforeEach(() => {
    headDocumentMock.mockResolvedValue({ sizeBytes: PDF_BUFFER.length });
    readDocumentMock.mockResolvedValue(PDF_BUFFER);
  });

  it('rejects a non-private/ key', async () => {
    for (const badKey of [
      '0123456789abcdef0123456789abcdef',
      'payments/pay-1/screenshot',
      '/var/legacy/file.pdf',
    ]) {
      await expect(service.confirmUpload('user-1', badKey, {})).rejects.toThrow(
        BadRequestException,
      );
    }
  });

  it('validates the downloaded buffer server-side before persisting', async () => {
    readDocumentMock.mockResolvedValue(Buffer.from('not-a-document'));

    await expect(
      service.confirmUpload('user-1', 'private/identity/user-1/1-doc.pdf', {
        contentType: 'application/pdf',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects an oversize object from its head metadata before downloading it', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: 10 * 1024 * 1024 + 1 });

    await expect(
      service.confirmUpload('user-1', 'private/identity/user-1/1-doc.pdf', {
        contentType: 'application/pdf',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('persists an R2_PRIVATE row and fires audit + ClamAV on valid confirm', async () => {
    readDocumentMock.mockResolvedValue(PDF_BUFFER);

    const result = await service.confirmUpload(
      'user-1',
      'private/identity/user-1/ts-id.pdf',
      { documentKind: 'NATIONAL_ID', originalname: 'id.pdf', contentType: 'application/pdf' },
    );

    expect(result).toMatchObject({ status: 'SUBMITTED' });
    const dbData = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(dbData.storageBackend).toBe('R2_PRIVATE');
    expect(dbData.mimeType).toBe('application/pdf');
    expect(auditActions()).toContain('PRIVATE_DOC_UPLOADED');

    await flushSetImmediate();
    expect(scanBufferMock).toHaveBeenCalled();
  });
});
