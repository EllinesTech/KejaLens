import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { createHash } from 'crypto';
import { PrivateDocsService } from './private-docs.service';
import * as documentStore from '../storage/document-store';
import { scanBuffer } from '../storage/clamav-client';

// ---------------------------------------------------------------------------
// Mocks — document-store, ClamAV client, PrismaService and AuditService are
// all constructor/module injected, so plain jest.mock fns suffice.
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
}));

jest.mock('../storage/clamav-client', () => ({
  scanBuffer: jest.fn(),
}));

const writeDocumentMock = documentStore.writeDocument as unknown as jest.Mock;
const readDocumentMock = documentStore.readDocument as unknown as jest.Mock;
const deleteDocumentMock = documentStore.deleteDocument as unknown as jest.Mock;
const documentExistsMock = documentStore.documentExists as unknown as jest.Mock;
const headDocumentMock = documentStore.headDocument as unknown as jest.Mock;
const listPrivateDocumentKeysMock = documentStore.listPrivateDocumentKeys as unknown as jest.Mock;
const getPresignedDocumentUrlMock = documentStore.getPresignedDocumentUrl as unknown as jest.Mock;
const getPresignedUploadUrlMock = documentStore.getPresignedUploadUrl as unknown as jest.Mock;
const scanBufferMock = scanBuffer as unknown as jest.Mock;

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
  payment: {
    findMany: jest.fn(),
  },
};

const auditMock = { log: jest.fn() };

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const PDF_BUFFER = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(32, 1)]);
const JPEG_BUFFER = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(32, 2)]);
const PNG_BUFFER = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(32, 3)]);
const WEBP_BUFFER = Buffer.concat([
  Buffer.from('RIFF'),
  Buffer.alloc(4),
  Buffer.from('WEBP'),
  Buffer.alloc(24, 4),
]);

function fileFor(buffer: Buffer, mime: string) {
  return {
    buffer,
    originalname: `doc.${mime === 'application/pdf' ? 'pdf' : 'bin'}`,
    mimetype: mime,
    size: buffer.length,
  };
}

function createdDoc(overrides: Record<string, unknown> = {}) {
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
  return auditMock.log.mock.calls.map((call) => call[0].action as string);
}

async function flushAsyncScan(): Promise<void> {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

beforeEach(() => {
  jest.clearAllMocks();
  delete process.env.SIGNED_URL_TTL_SECONDS;
  prismaMock.verificationDocument.findMany.mockResolvedValue([]);
  prismaMock.verificationDocument.create.mockImplementation(
    async (args: { data: Record<string, unknown> }) => createdDoc(args.data as never),
  );
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('PrivateDocsService uploadDocument', () => {
  let service: PrivateDocsService;

  beforeEach(() => {
    service = new PrivateDocsService(prismaMock as never, auditMock as never);
    writeDocumentMock.mockResolvedValue(undefined);
    scanBufferMock.mockResolvedValue('CLEAN');
  });

  it.each([
    ['pdf', PDF_BUFFER, 'application/pdf'],
    ['jpeg', JPEG_BUFFER, 'image/jpeg'],
    ['png', PNG_BUFFER, 'image/png'],
    ['webp', WEBP_BUFFER, 'image/webp'],
  ])('accepts and audits a valid %s upload', async (_label, buffer, mime) => {
    const result = await service.uploadDocument('user-1', fileFor(buffer, mime), 'NATIONAL_ID');

    expect(result).toMatchObject({ storageKey: expect.stringMatching(/^private\//) });
    expect(writeDocumentMock).toHaveBeenCalledTimes(1);
    expect(writeDocumentMock.mock.calls[0][1]).toMatch(/^private\/identity\/user-1\//);
    const data = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(data.storageBackend).toBe('R2_PRIVATE');
    expect(data.status).toBe('SUBMITTED');
    expect(data.scanStatus).toBe('PENDING');
    expect(data.mimeType).toBe(mime);
    expect(data.sha256).toBe(createHash('sha256').update(buffer).digest('hex'));
    expect(auditActions()).toContain('PRIVATE_DOC_UPLOADED');
    expect(JSON.stringify(result)).not.toContain('signed');
  });

  it('rejects a disallowed MIME type with BadRequestException', async () => {
    await expect(
      service.uploadDocument('user-1', fileFor(PDF_BUFFER, 'application/zip'), 'NATIONAL_ID'),
    ).rejects.toThrow(BadRequestException);

    expect(writeDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects a buffer whose magic bytes disagree with the declared MIME', async () => {
    await expect(
      service.uploadDocument('user-1', fileFor(PDF_BUFFER, 'image/png'), 'NATIONAL_ID'),
    ).rejects.toThrow(BadRequestException);

    expect(writeDocumentMock).not.toHaveBeenCalled();
  });

  it('rejects an oversized buffer with BadRequestException', async () => {
    const big = { ...fileFor(PDF_BUFFER, 'application/pdf'), size: 10 * 1024 * 1024 + 1 };

    await expect(service.uploadDocument('user-1', big, 'NATIONAL_ID')).rejects.toThrow(
      BadRequestException,
    );

    expect(writeDocumentMock).not.toHaveBeenCalled();
  });

  it('supersedes prior non-deleted documents of the same kind without deleting objects', async () => {
    prismaMock.verificationDocument.findMany.mockResolvedValue([
      { id: 'doc-old', storageKey: 'private/identity/user-1/old' },
    ]);

    await service.uploadDocument('user-1', fileFor(PDF_BUFFER, 'application/pdf'), 'NATIONAL_ID');

    expect(prismaMock.verificationDocument.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['doc-old'] } },
        data: expect.objectContaining({ supersededAt: expect.any(Date) }),
      }),
    );
    expect(auditActions()).toContain('PRIVATE_DOC_SUPERSEDED');
    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });

  it('runs the async ClamAV scan and records the scan status', async () => {
    await service.uploadDocument('user-1', fileFor(PDF_BUFFER, 'application/pdf'), 'NATIONAL_ID');
    await flushAsyncScan();

    expect(scanBufferMock).toHaveBeenCalled();
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { scanStatus: 'CLEAN' } }),
    );
  });
});

describe('PrivateDocsService requestUploadUrl', () => {
  it('issues a presigned PUT URL only, with an issuance audit entry', async () => {
    getPresignedUploadUrlMock.mockResolvedValue('https://signed.example/put');
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);

    const result = await service.requestUploadUrl(
      'user-1',
      'NATIONAL_ID',
      'id.pdf',
      'application/pdf',
    );

    expect(result.presignedUrl).toBe('https://signed.example/put');
    expect(result.storageKey).toMatch(/^private\/identity\/user-1\//);
    expect(getPresignedUploadUrlMock).toHaveBeenCalledWith(
      result.storageKey,
      'application/pdf',
    );
    expect(auditActions()).toContain('PRIVATE_DOC_UPLOAD_URL_ISSUED');
    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
  });

  it('includes maxSizeBytes in the response so callers can enforce the 10 MB upload limit client-side', async () => {
    // R2 presigned PUT does not support ContentLengthRange conditions (presigned
    // POST is not supported by R2). The 10 MB cap is enforced server-side by a
    // HeadObject check in confirmUpload before the buffer is ever downloaded.
    // maxSizeBytes is returned here so the client can enforce the same limit
    // before uploading and avoid an unnecessary round-trip to R2.
    getPresignedUploadUrlMock.mockResolvedValue('https://signed.example/put');
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);

    const result = await service.requestUploadUrl(
      'user-1',
      'NATIONAL_ID',
      'id.pdf',
      'application/pdf',
    );

    expect(result).toMatchObject({
      presignedUrl: 'https://signed.example/put',
      maxSizeBytes: 10 * 1024 * 1024,
    });
  });

  it('rejects a disallowed content type', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);

    await expect(
      service.requestUploadUrl('user-1', 'NATIONAL_ID', 'x.exe', 'application/octet-stream'),
    ).rejects.toThrow(BadRequestException);

    expect(getPresignedUploadUrlMock).not.toHaveBeenCalled();
  });
});

describe('PrivateDocsService confirmUpload', () => {
  let service: PrivateDocsService;

  const OWNED_KEY = 'private/identity/user-1/1-id.pdf';

  beforeEach(() => {
    service = new PrivateDocsService(prismaMock as never, auditMock as never);
    headDocumentMock.mockResolvedValue({ sizeBytes: PDF_BUFFER.length });
    readDocumentMock.mockResolvedValue(PDF_BUFFER);
    deleteDocumentMock.mockResolvedValue(undefined);
    scanBufferMock.mockResolvedValue('CLEAN');
  });

  it('rejects storage keys that do not start with private/', async () => {
    for (const badKey of [
      'payments/pay-1/screenshot-1',
      '0123456789abcdef0123456789abcdef',
      '/var/kejalens/documents/legacy.pdf',
    ]) {
      await expect(service.confirmUpload('user-1', badKey, {})).rejects.toThrow(
        BadRequestException,
      );
    }

    expect(headDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects a storage key whose user segment belongs to another user', async () => {
    await expect(service.confirmUpload('user-1', 'private/identity/user-2/1-id.pdf', {})).rejects.toThrow(
      BadRequestException,
    );

    expect(headDocumentMock).not.toHaveBeenCalled();
    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects payment screenshot keys outright', async () => {
    await expect(
      service.confirmUpload('user-1', 'private/payments/pay-1/1-screenshot', {}),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects a missing R2 object with NotFoundException', async () => {
    headDocumentMock.mockResolvedValue(null);

    await expect(service.confirmUpload('user-1', OWNED_KEY, {})).rejects.toThrow(
      NotFoundException,
    );

    expect(readDocumentMock).not.toHaveBeenCalled();
  });

  it('validates the downloaded object server-side and persists an R2_PRIVATE row', async () => {
    const result = await service.confirmUpload('user-1', OWNED_KEY, {
      documentKind: 'NATIONAL_ID',
      originalname: 'id.pdf',
      contentType: 'application/pdf',
      documentType: 'ID',
    });

    expect(headDocumentMock).toHaveBeenCalledWith(OWNED_KEY);
    expect(readDocumentMock).toHaveBeenCalledWith(OWNED_KEY);
    const data = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(data.storageKey).toBe(OWNED_KEY);
    expect(data.storageBackend).toBe('R2_PRIVATE');
    expect(data.mimeType).toBe('application/pdf');
    expect(data.sizeBytes).toBe(PDF_BUFFER.length);
    expect(data.sha256).toBe(createHash('sha256').update(PDF_BUFFER).digest('hex'));
    expect(data.status).toBe('SUBMITTED');
    expect(result).toMatchObject({ id: 'doc-1', status: 'SUBMITTED' });
    expect(deleteDocumentMock).not.toHaveBeenCalled();

    await flushAsyncScan();
    expect(scanBufferMock).toHaveBeenCalled();
  });

  it('rejects an oversize object via its head metadata before downloading it, and deletes the orphan', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: 10 * 1024 * 1024 + 1 });

    await expect(
      service.confirmUpload('user-1', OWNED_KEY, {
        contentType: 'application/pdf',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
    expect(deleteDocumentMock).toHaveBeenCalledWith(OWNED_KEY);
  });

  it('rejects an uploaded object whose magic bytes fail validation and deletes the orphan', async () => {
    readDocumentMock.mockResolvedValue(Buffer.from('not-a-real-document'));

    await expect(
      service.confirmUpload('user-1', OWNED_KEY, {
        contentType: 'application/pdf',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
    expect(deleteDocumentMock).toHaveBeenCalledWith(OWNED_KEY);
  });

  it('still rejects when the downloaded buffer itself exceeds 10 MB', async () => {
    readDocumentMock.mockResolvedValue(Buffer.concat([PDF_BUFFER, Buffer.alloc(10 * 1024 * 1024)]));

    await expect(
      service.confirmUpload('user-1', OWNED_KEY, {
        contentType: 'application/pdf',
      }),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('PrivateDocsService sweepOrphanedPrivateObjects', () => {
  it('deletes only stale private/ keys that no DB row references', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    deleteDocumentMock.mockResolvedValue(undefined);

    const staleTs = Date.now() - 48 * 60 * 60 * 1000;
    const freshTs = Date.now() - 60 * 1000;
    listPrivateDocumentKeysMock.mockResolvedValue([
      'private/identity/user-1/1-referenced.pdf',
      `private/identity/user-1/${staleTs}-orphan.pdf`,
      `private/payments/pay-1/${staleTs}-screenshot-referenced`,
      `private/identity/user-9/${freshTs}-unconfirmed.pdf`,
      `private/identity/user-9/notimestamp.pdf`,
    ]);
    prismaMock.verificationDocument.findMany.mockResolvedValue([
      { storageKey: 'private/identity/user-1/1-referenced.pdf' },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([
      { screenshotKey: `private/payments/pay-1/${staleTs}-screenshot-referenced` },
    ]);

    const result = await service.sweepOrphanedPrivateObjects();

    expect(result).toEqual({ scanned: 5, deleted: 1 });
    expect(deleteDocumentMock).toHaveBeenCalledTimes(1);
    expect(deleteDocumentMock).toHaveBeenCalledWith(
      `private/identity/user-1/${staleTs}-orphan.pdf`,
    );
    expect(auditActions()).toContain('PRIVATE_DOC_ORPHAN_SWEEP');
  });

  it('never deletes anything while every listed key is referenced or fresh', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    listPrivateDocumentKeysMock.mockResolvedValue([
      'private/identity/user-1/1-referenced.pdf',
      `private/identity/user-1/${Date.now()}-unconfirmed.pdf`,
    ]);
    prismaMock.verificationDocument.findMany.mockResolvedValue([
      { storageKey: 'private/identity/user-1/1-referenced.pdf' },
    ]);
    prismaMock.payment.findMany.mockResolvedValue([]);

    const result = await service.sweepOrphanedPrivateObjects();

    expect(result.deleted).toBe(0);
    expect(deleteDocumentMock).not.toHaveBeenCalled();
    expect(auditActions()).not.toContain('PRIVATE_DOC_ORPHAN_SWEEP');
  });
});

describe('PrivateDocsService getSignedDownloadUrl', () => {
  let service: PrivateDocsService;

  beforeEach(() => {
    service = new PrivateDocsService(prismaMock as never, auditMock as never);
    documentExistsMock.mockResolvedValue(true);
    getPresignedDocumentUrlMock.mockResolvedValue('https://signed.example/get');
  });

  it('issues a signed URL to the owner with a TTL capped at 900 seconds', async () => {
    process.env.SIGNED_URL_TTL_SECONDS = '9999';
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

    const result = await service.getSignedDownloadUrl('user-1', ['HUNTER'], 'doc-1');

    expect(result.url).toBe('https://signed.example/get');
    expect(result.expiresInSeconds).toBe(900);
    expect(getPresignedDocumentUrlMock).toHaveBeenCalledWith(
      'private/identity/user-1/1700000000-id.pdf',
      900,
    );

    process.env.SIGNED_URL_TTL_SECONDS = '300';
    const short = await service.getSignedDownloadUrl('user-1', ['HUNTER'], 'doc-1');
    expect(short.expiresInSeconds).toBe(300);

    expect(auditActions()).toContain('PRIVATE_DOC_DOWNLOAD_URL_ISSUED');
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

  it('denies a non-owner without ADMIN/VERIFICATION_OFFICER with ForbiddenException and an audit entry', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

    await expect(
      service.getSignedDownloadUrl('user-2', ['HUNTER', 'TENANT'], 'doc-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
    expect(auditMock.log.mock.calls.at(-1)[0].detailJson).toContain('"DENIED"');
  });

  it('allows a VERIFICATION_OFFICER who is not the owner', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

    const result = await service.getSignedDownloadUrl('officer-1', ['VERIFICATION_OFFICER'], 'doc-1');

    expect(result.expiresInSeconds).toBe(900);
  });

  it('throws NotFoundException for an unknown document id', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(null);

    await expect(service.getSignedDownloadUrl('user-1', ['ADMIN'], 'nope')).rejects.toThrow(
      NotFoundException,
    );

    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });

  it('throws NotFoundException without presigning for a FILESYSTEM-backed row', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      createdDoc({ storageBackend: 'FILESYSTEM', storageKey: '0123456789abcdef0123456789abcdef' }),
    );

    await expect(service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1')).rejects.toThrow(
      NotFoundException,
    );

    expect(documentExistsMock).not.toHaveBeenCalled();
    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });

  it('throws NotFoundException when the R2 object is missing', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());
    documentExistsMock.mockResolvedValue(false);

    await expect(service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1')).rejects.toThrow(
      NotFoundException,
    );

    expect(getPresignedDocumentUrlMock).not.toHaveBeenCalled();
  });

  it('writes no issuance records when the presigner fails', async () => {
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());
    getPresignedDocumentUrlMock.mockRejectedValue(new Error('R2 presign failure'));

    await expect(service.getSignedDownloadUrl('user-1', ['ADMIN'], 'doc-1')).rejects.toThrow(
      'R2 presign failure',
    );

    // Audit event and access-log row are written only after the presigned URL
    // exists, so a presigner failure leaves no record of a successful issuance.
    expect(auditActions()).not.toContain('PRIVATE_DOC_DOWNLOAD_URL_ISSUED');
    expect(prismaMock.documentAccessLog.create).not.toHaveBeenCalled();
  });
});

describe('PrivateDocsService supersede', () => {
  it('sets supersededAt without deleting the storage object', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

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

  it('denies supersede to a non-owner without a privileged role', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

    await expect(service.supersede('user-2', ['HUNTER'], 'doc-1')).rejects.toThrow(
      ForbiddenException,
    );

    expect(prismaMock.verificationDocument.update).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });
});

describe('PrivateDocsService hardDelete', () => {
  it('requires ADMIN, marks deletedAt and deletes the R2 object for non-legacy keys', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    deleteDocumentMock.mockResolvedValue(undefined);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(createdDoc());

    const result = await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(result).toEqual({ id: 'doc-1', deleted: true });
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'doc-1' },
        data: expect.objectContaining({ deletedAt: expect.any(Date) }),
      }),
    );
    expect(deleteDocumentMock).toHaveBeenCalledWith('private/identity/user-1/1700000000-id.pdf');
    expect(auditActions()).toContain('PRIVATE_DOC_HARD_DELETED');
  });

  it('never deletes legacy filesystem objects', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);
    prismaMock.verificationDocument.findUnique.mockResolvedValue(
      createdDoc({ storageBackend: 'FILESYSTEM', storageKey: '0123456789abcdef0123456789abcdef' }),
    );

    await service.hardDelete('admin-1', ['ADMIN'], 'doc-1');

    expect(deleteDocumentMock).not.toHaveBeenCalled();
  });

  it('denies hard delete to a VERIFICATION_OFFICER with ForbiddenException and an audit entry', async () => {
    const service = new PrivateDocsService(prismaMock as never, auditMock as never);

    await expect(
      service.hardDelete('officer-1', ['VERIFICATION_OFFICER'], 'doc-1'),
    ).rejects.toThrow(ForbiddenException);

    expect(prismaMock.verificationDocument.findUnique).not.toHaveBeenCalled();
    expect(auditActions()).toContain('PRIVATE_DOC_ACCESS_DENIED');
  });
});
