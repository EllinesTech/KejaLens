/**
 * Tests focused on the presigned-key path of submitVerificationDocument —
 * the branch added in Phase 2. The multipart upload path and other methods
 * are covered in integration tests; this spec targets the new finding.
 */

import { BadRequestException } from '@nestjs/common';
import { createHash } from 'crypto';
import { VerificationService } from './verification.service';
import * as documentStore from '../storage/document-store';
import { scanBuffer } from '../storage/clamav-client';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

jest.mock('../storage/document-store', () => ({
  writeDocument: jest.fn(),
  readDocument: jest.fn(),
  deleteDocument: jest.fn(),
  headDocument: jest.fn(),
  listPrivateDocumentKeys: jest.fn(),
}));

jest.mock('../storage/clamav-client', () => ({
  scanBuffer: jest.fn().mockResolvedValue('CLEAN'),
}));

const writeDocumentMock = documentStore.writeDocument as unknown as jest.Mock;
const readDocumentMock = documentStore.readDocument as unknown as jest.Mock;
const deleteDocumentMock = documentStore.deleteDocument as unknown as jest.Mock;
const headDocumentMock = documentStore.headDocument as unknown as jest.Mock;

const scanBufferMock = scanBuffer as unknown as jest.Mock;

const prismaMock = {
  verificationDocument: {
    create: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
    findMany: jest.fn(),
    findUniqueOrThrow: jest.fn(),
  },
  user: {
    update: jest.fn(),
  },
  listing: {
    updateMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
  userRoleAssignment: {
    findMany: jest.fn(),
  },
  notification: {
    create: jest.fn(),
  },
};

const auditMock = { log: jest.fn() };

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/** Minimal valid PDF buffer */
const PDF_BUFFER = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(32, 1)]);
/** Minimal valid PNG buffer */
const PNG_BUFFER = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(32, 2)]);

const BASE_INPUT = {
  documentType: 'ID',
  documentNumber: 'ID/12345',
  issuedBy: 'Government',
};

const PRIVATE_STORAGE_KEY = 'private/identity/user-1/1700000000-id.pdf';

function createdDoc(overrides: Record<string, unknown> = {}) {
  return {
    id: 'doc-1',
    userId: 'user-1',
    kind: 'OTHER',
    storageKey: PRIVATE_STORAGE_KEY,
    storageBackend: 'R2_PRIVATE',
    mimeType: 'application/pdf',
    status: 'SUBMITTED',
    scanStatus: 'PENDING',
    deletedAt: null,
    supersededAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  prismaMock.verificationDocument.create.mockImplementation(
    async (args: { data: Record<string, unknown> }) => createdDoc(args.data as never),
  );
  prismaMock.user.update.mockResolvedValue({});
  prismaMock.userRoleAssignment.findMany.mockResolvedValue([]);
  prismaMock.notification.create.mockResolvedValue({});
  prismaMock.verificationDocument.update.mockResolvedValue({});
  prismaMock.verificationDocument.findUniqueOrThrow.mockResolvedValue(createdDoc());
});

// ---------------------------------------------------------------------------
// submitVerificationDocument — presigned-key path
// ---------------------------------------------------------------------------

describe('VerificationService submitVerificationDocument (presigned-key path)', () => {
  let service: VerificationService;

  beforeEach(() => {
    service = new VerificationService(prismaMock as never, auditMock as never);
  });

  it('downloads the R2 object, validates, and persists correct sizeBytes and sha256', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: PDF_BUFFER.length });
    readDocumentMock.mockResolvedValue(PDF_BUFFER);

    await service.submitVerificationDocument('user-1', {
      ...BASE_INPUT,
      storageKey: PRIVATE_STORAGE_KEY,
    });

    expect(headDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);
    expect(readDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);

    const data = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(data.sizeBytes).toBe(PDF_BUFFER.length);
    expect(data.sha256).toBe(createHash('sha256').update(PDF_BUFFER).digest('hex'));
    expect(data.mimeType).not.toBe('application/octet-stream');
    expect(data.storageBackend).toBe('R2_PRIVATE');
  });

  it('schedules the ClamAV scan on the presigned-key path so officers can review the document', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: PDF_BUFFER.length });
    readDocumentMock.mockResolvedValue(PDF_BUFFER);

    await service.submitVerificationDocument('user-1', {
      ...BASE_INPUT,
      storageKey: PRIVATE_STORAGE_KEY,
    });
    await new Promise<void>((resolve) => setImmediate(() => resolve()));

    expect(scanBufferMock).toHaveBeenCalledWith(PDF_BUFFER);
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { scanStatus: 'CLEAN' } }),
    );
  });

  it('rejects a storageKey that does not start with private/', async () => {
    await expect(
      service.submitVerificationDocument('user-1', {
        ...BASE_INPUT,
        storageKey: 'payments/pay-1/screenshot',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(headDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects a storageKey whose user segment belongs to another user', async () => {
    await expect(
      service.submitVerificationDocument('user-1', {
        ...BASE_INPUT,
        storageKey: 'private/identity/user-2/1700000000-id.pdf',
      }),
    ).rejects.toThrow(BadRequestException);

    expect(headDocumentMock).not.toHaveBeenCalled();
    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects when the referenced R2 object does not exist', async () => {
    headDocumentMock.mockResolvedValue(null);

    await expect(
      service.submitVerificationDocument('user-1', {
        ...BASE_INPUT,
        storageKey: PRIVATE_STORAGE_KEY,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
  });

  it('rejects an oversize R2 object from its head metadata without downloading it, and deletes the orphan', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: 10 * 1024 * 1024 + 1 });
    deleteDocumentMock.mockResolvedValue(undefined);

    await expect(
      service.submitVerificationDocument('user-1', {
        ...BASE_INPUT,
        storageKey: PRIVATE_STORAGE_KEY,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(readDocumentMock).not.toHaveBeenCalled();
    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
    expect(deleteDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);
  });

  it('rejects an R2 object whose magic bytes are not in the allowlist, and deletes the orphan', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: 16 });
    readDocumentMock.mockResolvedValue(Buffer.from('not-a-document-at-all'));
    deleteDocumentMock.mockResolvedValue(undefined);

    await expect(
      service.submitVerificationDocument('user-1', {
        ...BASE_INPUT,
        storageKey: PRIVATE_STORAGE_KEY,
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.verificationDocument.create).not.toHaveBeenCalled();
    expect(deleteDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);
  });

  it('accepts a valid PNG from R2 and persists the correct mimeType', async () => {
    headDocumentMock.mockResolvedValue({ sizeBytes: PNG_BUFFER.length });
    readDocumentMock.mockResolvedValue(PNG_BUFFER);

    await service.submitVerificationDocument('user-1', {
      ...BASE_INPUT,
      storageKey: PRIVATE_STORAGE_KEY,
    });

    const data = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(data.mimeType).toBe('image/png');
    expect(data.sizeBytes).toBe(PNG_BUFFER.length);
    expect(data.sha256).toBe(createHash('sha256').update(PNG_BUFFER).digest('hex'));
  });
});

// ---------------------------------------------------------------------------
// submitVerificationDocument — multipart upload path (smoke test)
// ---------------------------------------------------------------------------

describe('VerificationService submitVerificationDocument (multipart path)', () => {
  it('writes to R2 and persists metadata for a valid file upload', async () => {
    writeDocumentMock.mockResolvedValue(undefined);
    const service = new VerificationService(prismaMock as never, auditMock as never);

    await service.submitVerificationDocument(
      'user-1',
      BASE_INPUT,
      {
        buffer: PDF_BUFFER,
        originalname: 'id.pdf',
        mimetype: 'application/pdf',
        size: PDF_BUFFER.length,
      },
    );

    expect(writeDocumentMock).toHaveBeenCalledTimes(1);
    const data = prismaMock.verificationDocument.create.mock.calls[0][0].data;
    expect(data.sizeBytes).toBe(PDF_BUFFER.length);
    expect(data.sha256).toBe(createHash('sha256').update(PDF_BUFFER).digest('hex'));
    expect(data.storageBackend).toBe('R2_PRIVATE');
    expect(readDocumentMock).not.toHaveBeenCalled();
  });
});
// ---------------------------------------------------------------------------
// rejectDocument — rejected-document R2 object cleanup
// ---------------------------------------------------------------------------
describe('VerificationService rejectDocument', () => {
  let service: VerificationService;
  beforeEach(() => {
    service = new VerificationService(prismaMock as never, auditMock as never);
  });
  it('marks the document REJECTED and deletes its R2 private object', async () => {
    deleteDocumentMock.mockResolvedValue(undefined);
    prismaMock.verificationDocument.update.mockResolvedValue(createdDoc({ status: 'REJECTED' }));
    await service.rejectDocument('officer-1', 'doc-1', 'unreadable scan');
    expect(prismaMock.verificationDocument.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'REJECTED', reviewNote: 'unreadable scan' }),
      }),
    );
    expect(deleteDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);
  });
  it('does not fail the rejection when the storage object is already missing', async () => {
    deleteDocumentMock.mockRejectedValue(new Error('NoSuchKey: object already gone'));
    prismaMock.verificationDocument.update.mockResolvedValue(createdDoc({ status: 'REJECTED' }));
    await expect(
      service.rejectDocument('officer-1', 'doc-1', 'unreadable scan'),
    ).resolves.toBeTruthy();
    expect(prismaMock.verificationDocument.update).toHaveBeenCalled();
    expect(deleteDocumentMock).toHaveBeenCalledWith(PRIVATE_STORAGE_KEY);
  });
  it('keeps the rejection working for legacy filesystem-backed documents', async () => {
    const legacyKey = 'a'.repeat(32);
    prismaMock.verificationDocument.findUniqueOrThrow.mockResolvedValue(
      createdDoc({ storageBackend: 'FILESYSTEM', storageKey: legacyKey }),
    );
    deleteDocumentMock.mockResolvedValue(undefined);
    prismaMock.verificationDocument.update.mockResolvedValue(createdDoc({ status: 'REJECTED' }));
    await service.rejectDocument('officer-1', 'doc-1', 'unreadable scan');
    // deleteDocument is invoked for the legacy key too; the store itself
    // treats filesystem keys as a preservation no-op.
    expect(deleteDocumentMock).toHaveBeenCalledWith(legacyKey);
    expect(prismaMock.verificationDocument.update).toHaveBeenCalled();
  });
});
