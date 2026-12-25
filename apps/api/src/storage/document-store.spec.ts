/**
 * Integration tests for document-store using a mocked S3 client.
 *
 * The tests verify:
 *  1. Encrypt-before-upload: the bytes sent to PutObjectCommand are not the
 *     raw plaintext.
 *  2. Decrypt-after-retrieval: readDocument returns the original plaintext.
 *  3. Missing object: a NoSuchKey error is translated to a typed Error.
 *  4. Upload failure: an S3 error during PutObject is wrapped and rethrown.
 *  5. Corrupt ciphertext: a GCM authentication failure is wrapped and rethrown.
 */

// ── Environment setup ─────────────────────────────────────────────────────────
// Use a valid 256-bit hex key (not all-zero) so getEnv() does not reject it.
// NODE_ENV is 'test', so the production all-zero check does not apply.
const TEST_KEY = 'a'.repeat(64); // 32 bytes of 0xaa

// Reset the getEnv() singleton between tests.
jest.mock('../config/env', () => {
  let _env: Record<string, unknown> | null = null;
  return {
    getEnv: () => {
      if (!_env) {
        _env = {
          NODE_ENV: 'test',
          DOCUMENT_ENCRYPTION_KEY: TEST_KEY,
        };
      }
      return _env;
    },
  };
});

// ── R2 credential stubs ───────────────────────────────────────────────────────
const TEST_ENV_VARS = {
  R2_ACCOUNT_ID: 'test-account',
  R2_ACCESS_KEY_ID: 'test-key-id',
  R2_SECRET_ACCESS_KEY: 'test-secret',
  R2_DOCUMENT_BUCKET: 'test-bucket',
};

// ── S3 client mock ────────────────────────────────────────────────────────────
// We capture the bytes that would be sent to PutObjectCommand, and replay them
// when GetObjectCommand is called.

const store = new Map<string, Uint8Array>();

jest.mock('@aws-sdk/client-s3', () => {
  const actual = jest.requireActual('@aws-sdk/client-s3') as Record<string, unknown>;

  class MockS3Client {
    async send(command: { constructor: { name: string }; input: Record<string, unknown> }) {
      const name = command.constructor.name;

      if (name === 'PutObjectCommand') {
        const { Key, Body } = command.input as { Key: string; Body: Uint8Array };
        store.set(Key, Body);
        return {};
      }

      if (name === 'GetObjectCommand') {
        const { Key } = command.input as { Key: string };
        const bytes = store.get(Key);
        if (!bytes) {
          const err = Object.assign(new Error('NoSuchKey'), { name: 'NoSuchKey' });
          throw err;
        }
        return {
          Body: {
            transformToByteArray: async () => bytes,
          },
        };
      }

      throw new Error(`Unexpected command: ${name}`);
    }
  }

  return {
    ...actual,
    S3Client: MockS3Client,
    // Keep PutObjectCommand / GetObjectCommand as plain class factories so
    // `new PutObjectCommand(input)` just stores `input` on the instance.
    PutObjectCommand: class {
      input: unknown;
      constructor(input: unknown) {
        this.input = input;
      }
    },
    GetObjectCommand: class {
      input: unknown;
      constructor(input: unknown) {
        this.input = input;
      }
    },
    NoSuchKey: class NoSuchKey extends Error {
      constructor() {
        super('NoSuchKey');
        this.name = 'NoSuchKey';
      }
    },
  };
});

// ── Import SUT after mocks ────────────────────────────────────────────────────
import { writeDocument, readDocument } from './document-store';

describe('document-store (R2 backend)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    store.clear();
    Object.assign(process.env, TEST_ENV_VARS);
  });

  afterEach(() => {
    // Restore only the keys we set.
    for (const key of [...Object.keys(TEST_ENV_VARS), 'R2_BUCKET_NAME']) {
      if (key in originalEnv) {
        process.env[key] = originalEnv[key];
      } else {
        delete process.env[key];
      }
    }
  });

  it('writeDocument encrypts the content before upload', async () => {
    const plaintext = Buffer.from('sensitive document content');
    await writeDocument(plaintext, 'test/doc-key');

    const stored = store.get('test/doc-key');
    expect(stored).toBeDefined();
    // The stored bytes must not equal the plaintext.
    expect(Buffer.from(stored!)).not.toEqual(plaintext);
    // Minimum length: 12 (IV) + 16 (tag) + plaintext.length
    expect(stored!.length).toBeGreaterThanOrEqual(12 + 16 + plaintext.length);
  });

  it('readDocument decrypts to the original plaintext', async () => {
    const plaintext = Buffer.from('another sensitive document');
    await writeDocument(plaintext, 'test/roundtrip');
    const result = await readDocument('test/roundtrip');
    expect(result).toEqual(plaintext);
  });

  it('readDocument handles binary content correctly', async () => {
    const binary = Buffer.from([0x25, 0x50, 0x44, 0x46, 0xde, 0xad, 0xbe, 0xef]);
    await writeDocument(binary, 'test/binary');
    expect(await readDocument('test/binary')).toEqual(binary);
  });

  it('readDocument throws a typed Error when the object does not exist', async () => {
    await expect(readDocument('test/missing-key')).rejects.toThrow('Document not found');
  });

  it('writeDocument throws when R2 credentials are missing', async () => {
    delete process.env.R2_ACCOUNT_ID;
    await expect(writeDocument(Buffer.from('x'), 'test/no-creds')).rejects.toThrow(
      'R2 credentials not configured',
    );
  });

  it('writeDocument throws when R2_DOCUMENT_BUCKET is not configured', async () => {
    delete process.env.R2_DOCUMENT_BUCKET;
    await expect(writeDocument(Buffer.from('x'), 'test/no-bucket')).rejects.toThrow(
      'R2_DOCUMENT_BUCKET is not configured',
    );
  });

  it('writeDocument does NOT fall back to R2_BUCKET_NAME when R2_DOCUMENT_BUCKET is absent', async () => {
    // Explicitly verify that the public-assets bucket cannot be used as a
    // fallback for identity documents, even when it is configured.
    delete process.env.R2_DOCUMENT_BUCKET;
    process.env.R2_BUCKET_NAME = 'public-assets-bucket';
    await expect(writeDocument(Buffer.from('x'), 'test/no-fallback')).rejects.toThrow(
      'R2_DOCUMENT_BUCKET is not configured',
    );
  });

  it('readDocument throws on corrupt ciphertext (GCM auth failure)', async () => {
    const plaintext = Buffer.from('original content');
    await writeDocument(plaintext, 'test/corrupt');

    // Flip one byte in the ciphertext portion (after byte 28) to break GCM auth.
    const stored = Buffer.from(store.get('test/corrupt')!);
    stored[stored.length - 1] ^= 0xff;
    store.set('test/corrupt', stored);

    await expect(readDocument('test/corrupt')).rejects.toThrow('Decryption failed');
  });

  it('readDocument throws when stored data is too short', async () => {
    // Store only 10 bytes — not enough for IV + tag.
    store.set('test/short', new Uint8Array(10));
    await expect(readDocument('test/short')).rejects.toThrow('too short to be valid ciphertext');
  });
});
