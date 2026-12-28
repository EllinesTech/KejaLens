import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import {
  writeDocument,
  readDocument,
  deleteDocument,
  documentExists,
  headDocument,
  listPrivateDocumentKeys,
  getPresignedDocumentUrl,
  getPresignedUploadUrl,
  DocumentNotFoundError,
} from './document-store';
import * as s3mod from '@aws-sdk/client-s3';
import * as fsmod from 'fs';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

// ---------------------------------------------------------------------------
// Mocks — follow the jest.mock style of payments.service.spec.ts: the modules
// are mocked before the store under test is imported.
// ---------------------------------------------------------------------------

jest.mock('../config/env', () => ({
  getEnv: jest.fn(() => ({
    DOCUMENT_ENCRYPTION_KEY: 'ab'.repeat(32),
  })),
}));

jest.mock('fs', () => {
  const promises = {
    readFile: jest.fn(),
    writeFile: jest.fn(),
    mkdir: jest.fn(),
    access: jest.fn(),
    stat: jest.fn(),
  };
  return { __esModule: true, default: { promises }, promises };
});

jest.mock('@aws-sdk/client-s3', () => {
  const send = jest.fn();
  class S3Client {
    send = send;
    constructor(_config: unknown) {}
  }
  class PutObjectCommand {
    constructor(public input: unknown) {}
  }
  class GetObjectCommand {
    constructor(public input: unknown) {}
  }
  class DeleteObjectCommand {
    constructor(public input: unknown) {}
  }
  class HeadObjectCommand {
    constructor(public input: unknown) {}
  }
  class ListObjectsV2Command {
    constructor(public input: unknown) {}
  }
  return {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    DeleteObjectCommand,
    HeadObjectCommand,
    ListObjectsV2Command,
    __send: send,
  };
});

jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: jest.fn(async () => 'https://signed.example/private-object'),
}));

const sendMock = (s3mod as unknown as { __send: jest.Mock }).__send;
const fsPromises = (fsmod as unknown as { promises: Record<string, jest.Mock> }).promises;
const getSignedUrlMock = getSignedUrl as unknown as jest.Mock;

const PRIVATE_BUCKET = 'kejalens-private-docs';
const PRIVATE_KEY = 'private/identity/user-1/1700000000-id.pdf';
const HEX_KEY = '0123456789abcdef0123456789abcdef';
const PAYMENTS_KEY = 'payments/pay-1/screenshot-1700000000';
const ABS_KEY = '/var/kejalens/documents/legacy.pdf';

const PLAINTEXT = Buffer.from('super-secret-document-bytes');
const ENV_KEYS = [
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_PRIVATE_BUCKET_NAME',
  'DOCUMENT_STORAGE_PATH',
  'SIGNED_URL_TTL_SECONDS',
];
const savedEnv: Record<string, string | undefined> = {};

/** Build the exact AES-256-GCM envelope the legacy writer produces. */
function encryptForLegacyFs(plain: Buffer): Buffer {
  const keyBuf = Buffer.from('ab'.repeat(32), 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

/** Reverse the envelope so write assertions can be deterministic (random IV). */
function decryptLegacyFs(payload: Buffer): Buffer {
  const keyBuf = Buffer.from('ab'.repeat(32), 'hex');
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const encrypted = payload.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

function commandInput(cmd: unknown): Record<string, unknown> {
  return (cmd as { input: Record<string, unknown> }).input;
}

beforeAll(() => {
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
});

afterAll(() => {
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

beforeEach(() => {
  jest.clearAllMocks();
  process.env.R2_ACCOUNT_ID = 'acct';
  process.env.R2_ACCESS_KEY_ID = 'ak';
  process.env.R2_SECRET_ACCESS_KEY = 'sk';
  process.env.R2_PRIVATE_BUCKET_NAME = PRIVATE_BUCKET;
  process.env.DOCUMENT_STORAGE_PATH = '/tmp/kejalens-docs-test';
});

// ---------------------------------------------------------------------------
// writeDocument routing
// ---------------------------------------------------------------------------

describe('document-store writeDocument routing', () => {
  it('puts private/ keys to the R2 private bucket and never touches the filesystem', async () => {
    await writeDocument(PLAINTEXT, PRIVATE_KEY);

    expect(sendMock).toHaveBeenCalledTimes(1);
    const cmd = sendMock.mock.calls[0][0];
    expect(cmd).toBeInstanceOf(s3mod.PutObjectCommand);
    expect(commandInput(cmd)).toMatchObject({
      Bucket: PRIVATE_BUCKET,
      Key: PRIVATE_KEY,
      Body: PLAINTEXT,
    });
    expect(fsPromises.writeFile).not.toHaveBeenCalled();
    expect(fsPromises.mkdir).not.toHaveBeenCalled();
  });

  it('writes legacy hex keys through the encrypted filesystem writer', async () => {
    await writeDocument(PLAINTEXT, HEX_KEY);

    expect(sendMock).not.toHaveBeenCalled();
    expect(fsPromises.mkdir).toHaveBeenCalledTimes(1);
    expect(fsPromises.writeFile).toHaveBeenCalledTimes(1);
    const [filePath, payload] = fsPromises.writeFile.mock.calls[0];
    expect(String(filePath)).toBe(`/tmp/kejalens-docs-test/${HEX_KEY}`);
    const written = payload as Buffer;
    expect(written.length).toBe(PLAINTEXT.length + 28);
    expect(decryptLegacyFs(written).equals(PLAINTEXT)).toBe(true);
  });

  it('writes legacy payments/ screenshot keys through the filesystem writer', async () => {
    await writeDocument(PLAINTEXT, PAYMENTS_KEY);

    expect(sendMock).not.toHaveBeenCalled();
    expect(fsPromises.writeFile).toHaveBeenCalledTimes(1);
    expect(String(fsPromises.writeFile.mock.calls[0][0])).toBe(
      `/tmp/kejalens-docs-test/${PAYMENTS_KEY}`,
    );
  });

  it('throws a clear configuration error when R2 credentials are missing', async () => {
    delete process.env.R2_ACCOUNT_ID;

    await expect(writeDocument(PLAINTEXT, PRIVATE_KEY)).rejects.toThrow(
      'R2 credentials not configured',
    );
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('throws a clear configuration error when the private bucket is missing', async () => {
    delete process.env.R2_PRIVATE_BUCKET_NAME;

    await expect(writeDocument(PLAINTEXT, PRIVATE_KEY)).rejects.toThrow(
      'R2_PRIVATE_BUCKET_NAME is not configured',
    );
  });
});

// ---------------------------------------------------------------------------
// readDocument routing
// ---------------------------------------------------------------------------

describe('document-store readDocument routing', () => {
  it('downloads private/ keys from the R2 private bucket', async () => {
    sendMock.mockResolvedValueOnce({
      Body: (async function* () {
        yield PLAINTEXT.subarray(0, 4);
        yield PLAINTEXT.subarray(4);
      })(),
    });

    const buf = await readDocument(PRIVATE_KEY);

    expect(buf.equals(PLAINTEXT)).toBe(true);
    const cmd = sendMock.mock.calls[0][0];
    expect(cmd).toBeInstanceOf(s3mod.GetObjectCommand);
    expect(commandInput(cmd)).toMatchObject({ Bucket: PRIVATE_BUCKET, Key: PRIVATE_KEY });
    expect(fsPromises.readFile).not.toHaveBeenCalled();
  });

  it('decrypts legacy hex keys from the filesystem', async () => {
    fsPromises.readFile.mockResolvedValueOnce(encryptForLegacyFs(PLAINTEXT));

    const buf = await readDocument(HEX_KEY);

    expect(buf.equals(PLAINTEXT)).toBe(true);
    expect(sendMock).not.toHaveBeenCalled();
    expect(String(fsPromises.readFile.mock.calls[0][0])).toBe(
      `/tmp/kejalens-docs-test/${HEX_KEY}`,
    );
  });

  it('routes legacy payments/ keys to the filesystem reader', async () => {
    fsPromises.readFile.mockResolvedValueOnce(encryptForLegacyFs(PLAINTEXT));

    const buf = await readDocument(PAYMENTS_KEY);

    expect(buf.equals(PLAINTEXT)).toBe(true);
    expect(sendMock).not.toHaveBeenCalled();
    expect(String(fsPromises.readFile.mock.calls[0][0])).toBe(
      `/tmp/kejalens-docs-test/${PAYMENTS_KEY}`,
    );
  });

  it('routes absolute-path legacy keys to the filesystem reader', async () => {
    fsPromises.readFile.mockResolvedValueOnce(encryptForLegacyFs(PLAINTEXT));

    await expect(readDocument(ABS_KEY)).resolves.toBeDefined();

    expect(sendMock).not.toHaveBeenCalled();
    // Absolute legacy keys address the file directly — the base is not joined.
    expect(String(fsPromises.readFile.mock.calls[0][0])).toBe(ABS_KEY);
  });

  it('maps S3 NoSuchKey to a not-found style error for private keys', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('gone'), { name: 'NoSuchKey' }));

    await expect(readDocument(PRIVATE_KEY)).rejects.toBeInstanceOf(DocumentNotFoundError);
  });

  it('maps S3 404 metadata to a not-found style error for private keys', async () => {
    sendMock.mockRejectedValueOnce(
      Object.assign(new Error('not found'), { $metadata: { httpStatusCode: 404 } }),
    );

    await expect(readDocument(PRIVATE_KEY)).rejects.toBeInstanceOf(DocumentNotFoundError);
  });

  it('maps filesystem ENOENT to a not-found style error for legacy keys', async () => {
    fsPromises.readFile.mockRejectedValueOnce(Object.assign(new Error('enoent'), { code: 'ENOENT' }));

    await expect(readDocument(HEX_KEY)).rejects.toBeInstanceOf(DocumentNotFoundError);
  });

  it('propagates non-not-found S3 errors unchanged', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('denied'), { name: 'AccessDenied' }));

    await expect(readDocument(PRIVATE_KEY)).rejects.toThrow('denied');
  });
});

// ---------------------------------------------------------------------------
// deleteDocument routing
// ---------------------------------------------------------------------------

describe('document-store deleteDocument routing', () => {
  it('deletes private/ keys from the R2 private bucket', async () => {
    await deleteDocument(PRIVATE_KEY);

    expect(sendMock).toHaveBeenCalledTimes(1);
    const cmd = sendMock.mock.calls[0][0];
    expect(cmd).toBeInstanceOf(s3mod.DeleteObjectCommand);
    expect(commandInput(cmd)).toMatchObject({ Bucket: PRIVATE_BUCKET, Key: PRIVATE_KEY });
  });

  it('never issues S3 calls for legacy hex or payments/ keys', async () => {
    await deleteDocument(HEX_KEY);
    await deleteDocument(PAYMENTS_KEY);
    await deleteDocument(ABS_KEY);

    expect(sendMock).not.toHaveBeenCalled();
  });

  it('treats a missing R2 object as already deleted', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('gone'), { name: 'NotFound' }));

    await expect(deleteDocument(PRIVATE_KEY)).resolves.toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// documentExists routing
// ---------------------------------------------------------------------------

describe('document-store documentExists routing', () => {
  it('heads private/ keys against the R2 private bucket', async () => {
    sendMock.mockResolvedValueOnce({});

    await expect(documentExists(PRIVATE_KEY)).resolves.toBe(true);

    const cmd = sendMock.mock.calls[0][0];
    expect(cmd).toBeInstanceOf(s3mod.HeadObjectCommand);
    expect(commandInput(cmd)).toMatchObject({ Bucket: PRIVATE_BUCKET, Key: PRIVATE_KEY });
  });

  it('returns false when the R2 head surfaces NotFound or NoSuchKey', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('nf'), { name: 'NotFound' }));
    await expect(documentExists(PRIVATE_KEY)).resolves.toBe(false);

    sendMock.mockRejectedValueOnce(Object.assign(new Error('nk'), { name: 'NoSuchKey' }));
    await expect(documentExists(PRIVATE_KEY)).resolves.toBe(false);
  });

  it('rethrows non-not-found head errors', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('forbidden'), { name: 'Forbidden' }));

    await expect(documentExists(PRIVATE_KEY)).rejects.toThrow('forbidden');
  });

  it('checks the legacy filesystem for legacy keys without S3 calls', async () => {
    fsPromises.access.mockResolvedValueOnce(undefined);
    await expect(documentExists(HEX_KEY)).resolves.toBe(true);

    fsPromises.access.mockRejectedValueOnce(Object.assign(new Error('missing'), { code: 'ENOENT' }));
    await expect(documentExists(PAYMENTS_KEY)).resolves.toBe(false);

    expect(sendMock).not.toHaveBeenCalled();
  });

  it('checks absolute legacy path keys at their absolute path, never under the storage base', async () => {
    // Pre-Phase-2 rows can carry absolute storage keys. The existence check
    // must address that path directly — not /base/abs/path — so the behaviour
    // does not depend on POSIX path.join discarding the base.
    fsPromises.access.mockResolvedValueOnce(undefined);
    await expect(documentExists(ABS_KEY)).resolves.toBe(true);

    expect(sendMock).not.toHaveBeenCalled();
    expect(String(fsPromises.access.mock.calls[0][0])).toBe(ABS_KEY);

    fsPromises.access.mockRejectedValueOnce(Object.assign(new Error('missing'), { code: 'ENOENT' }));
    await expect(documentExists(ABS_KEY)).resolves.toBe(false);
  });
});

// ---------------------------------------------------------------------------
// headDocument / listPrivateDocumentKeys
// ---------------------------------------------------------------------------

describe('document-store headDocument routing', () => {
  it('heads private/ keys and returns the object content length without a body download', async () => {
    sendMock.mockResolvedValueOnce({ ContentLength: 1234, ContentType: 'application/pdf' });

    await expect(headDocument(PRIVATE_KEY)).resolves.toEqual({
      sizeBytes: 1234,
      contentType: 'application/pdf',
    });

    const cmd = sendMock.mock.calls[0][0];
    expect(cmd).toBeInstanceOf(s3mod.HeadObjectCommand);
    expect(commandInput(cmd)).toMatchObject({ Bucket: PRIVATE_BUCKET, Key: PRIVATE_KEY });
    expect(getSignedUrlMock).not.toHaveBeenCalled();
  });

  it('returns null when the head surfaces NotFound or NoSuchKey', async () => {
    sendMock.mockRejectedValueOnce(Object.assign(new Error('nf'), { name: 'NotFound' }));
    await expect(headDocument(PRIVATE_KEY)).resolves.toBeNull();

    sendMock.mockRejectedValueOnce(Object.assign(new Error('nk'), { name: 'NoSuchKey' }));
    await expect(headDocument(PRIVATE_KEY)).resolves.toBeNull();
  });

  it('returns null when the head response carries no content length', async () => {
    sendMock.mockResolvedValueOnce({});

    await expect(headDocument(PRIVATE_KEY)).resolves.toBeNull();
  });

  it('stats legacy keys on the filesystem without S3 calls', async () => {
    fsPromises.stat.mockResolvedValueOnce({ size: 42 });

    await expect(headDocument(HEX_KEY)).resolves.toEqual({ sizeBytes: 42 });

    expect(sendMock).not.toHaveBeenCalled();
    expect(String(fsPromises.stat.mock.calls[0][0])).toBe(`/tmp/kejalens-docs-test/${HEX_KEY}`);
  });

  it('stats absolute legacy path keys at their absolute path and maps ENOENT to null', async () => {
    fsPromises.stat.mockResolvedValueOnce({ size: 7 });
    await expect(headDocument(ABS_KEY)).resolves.toEqual({ sizeBytes: 7 });
    expect(String(fsPromises.stat.mock.calls[0][0])).toBe(ABS_KEY);

    fsPromises.stat.mockRejectedValueOnce(Object.assign(new Error('missing'), { code: 'ENOENT' }));
    await expect(headDocument(ABS_KEY)).resolves.toBeNull();
  });
});

describe('document-store listPrivateDocumentKeys', () => {
  it('lists every private/ key across paginated results from the private bucket', async () => {
    sendMock
      .mockResolvedValueOnce({
        Contents: [{ Key: 'private/identity/user-1/1-a.pdf' }],
        IsTruncated: true,
        NextContinuationToken: 'next-token',
      })
      .mockResolvedValueOnce({
        Contents: [{ Key: 'private/payments/pay-1/1-screenshot' }],
        IsTruncated: false,
      });

    await expect(listPrivateDocumentKeys()).resolves.toEqual([
      'private/identity/user-1/1-a.pdf',
      'private/payments/pay-1/1-screenshot',
    ]);

    expect(sendMock).toHaveBeenCalledTimes(2);
    const first = sendMock.mock.calls[0][0];
    const second = sendMock.mock.calls[1][0];
    expect(first).toBeInstanceOf(s3mod.ListObjectsV2Command);
    expect(commandInput(first)).toMatchObject({ Bucket: PRIVATE_BUCKET, Prefix: 'private/' });
    expect(commandInput(second)).toMatchObject({
      Bucket: PRIVATE_BUCKET,
      Prefix: 'private/',
      ContinuationToken: 'next-token',
    });
  });

  it('returns an empty list when the bucket holds no private objects', async () => {
    sendMock.mockResolvedValueOnce({ Contents: [], IsTruncated: false });

    await expect(listPrivateDocumentKeys()).resolves.toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Presigned URL issuance (private bucket only)
// ---------------------------------------------------------------------------

describe('document-store presigned URL issuance', () => {
  it('presigns a GET for a private/ key against the private bucket', async () => {
    await expect(getPresignedDocumentUrl(PRIVATE_KEY)).resolves.toBe(
      'https://signed.example/private-object',
    );

    expect(getSignedUrlMock).toHaveBeenCalledTimes(1);
    const [client, command, options] = getSignedUrlMock.mock.calls[0];
    expect(client).toBeInstanceOf(s3mod.S3Client);
    expect(commandInput(command)).toMatchObject({ Bucket: PRIVATE_BUCKET, Key: PRIVATE_KEY });
    expect(options).toMatchObject({ expiresIn: 900 });
  });

  it('presigns a PUT for a private/ key with the declared content type', async () => {
    await expect(getPresignedUploadUrl(PRIVATE_KEY, 'application/pdf')).resolves.toBe(
      'https://signed.example/private-object',
    );

    expect(getSignedUrlMock).toHaveBeenCalledTimes(1);
    const [, command, options] = getSignedUrlMock.mock.calls[0];
    expect(commandInput(command)).toMatchObject({
      Bucket: PRIVATE_BUCKET,
      Key: PRIVATE_KEY,
      ContentType: 'application/pdf',
    });
    expect(options.expiresIn).toBeLessThanOrEqual(900);
  });

  it('signs the ContentType header on presigned PUT to prevent MIME-type substitution; size is bounded server-side by HeadObject on confirm', async () => {
    // R2 presigned PUT does not support ContentLengthRange policy conditions
    // (R2 does not implement presigned POST). Signing ContentType prevents
    // the client from switching MIME type after the URL is issued. The 10 MB
    // cap is enforced server-side: confirmUpload calls headDocument and rejects
    // the object before downloading if its size exceeds MAX_DOCUMENT_BYTES.
    await getPresignedUploadUrl(PRIVATE_KEY, 'image/jpeg');

    const [, command] = getSignedUrlMock.mock.calls[0];
    const input = commandInput(command);
    expect(input).toMatchObject({ ContentType: 'image/jpeg' });
    // ContentLength is NOT signed in the URL to avoid requiring the client
    // to know the exact file size upfront; server-side HeadObject is the cap.
    expect(input).not.toHaveProperty('ContentLength');
  });

  it('never presigns legacy keys and throws instead', async () => {
    for (const legacyKey of [HEX_KEY, PAYMENTS_KEY, ABS_KEY]) {
      await expect(getPresignedDocumentUrl(legacyKey)).rejects.toThrow(/presigned URL/);
      await expect(getPresignedUploadUrl(legacyKey, 'application/pdf')).rejects.toThrow(
        /presigned URL/,
      );
    }

    expect(getSignedUrlMock).not.toHaveBeenCalled();
    expect(sendMock).not.toHaveBeenCalled();
  });
});
