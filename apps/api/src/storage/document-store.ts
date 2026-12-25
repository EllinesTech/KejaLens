import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getEnv } from '../config/env';

// ── Wire format ────────────────────────────────────────────────────────────────
// Bytes  0-11  : 12-byte random IV
// Bytes 12-27  : 16-byte GCM auth tag
// Bytes 28-…   : AES-256-GCM ciphertext
// ──────────────────────────────────────────────────────────────────────────────
// This format is identical to the previous filesystem implementation so that
// existing encrypted records remain readable without any migration.

function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'R2 credentials not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY.',
    );
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function getDocumentBucket(): string {
  // R2_DOCUMENT_BUCKET must be a dedicated private bucket for identity documents.
  // Falling back to R2_BUCKET_NAME (the public-assets bucket) is intentionally
  // rejected: verification documents must never share a bucket with public assets.
  const bucket = process.env.R2_DOCUMENT_BUCKET;
  if (!bucket) {
    throw new Error(
      'R2_DOCUMENT_BUCKET is not configured. ' +
        'Set this to a dedicated private R2 bucket for identity documents. ' +
        'Do not reuse R2_BUCKET_NAME (the public-assets bucket).',
    );
  }
  return bucket;
}

export async function writeDocument(buf: Buffer, key: string): Promise<void> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(buf), cipher.final()]);
  const tag = cipher.getAuthTag();
  const output = Buffer.concat([iv, tag, encrypted]);

  const client = getR2Client();
  const bucket = getDocumentBucket();

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: output,
        ContentType: 'application/octet-stream',
        // No ACL — bucket must be private (the default for R2).
      }),
    );
  } catch (err) {
    throw new Error(
      `Document upload failed for key "${key}": ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}

export async function readDocument(key: string): Promise<Buffer> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');

  const client = getR2Client();
  const bucket = getDocumentBucket();

  let data: Buffer;
  try {
    const response = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );
    if (!response.Body) {
      throw new Error(`Empty response body for key "${key}"`);
    }
    // `Body` is a `Readable` (Node) or `ReadableStream` (browser).
    // The SDK's `Body.transformToByteArray()` works in both runtimes.
    const bytes = await (response.Body as { transformToByteArray(): Promise<Uint8Array> }).transformToByteArray();
    data = Buffer.from(bytes);
  } catch (err) {
    // Check by name so the guard works against both the real SDK class and test mocks.
    if ((err as { name?: string })?.name === 'NoSuchKey') {
      throw new Error(`Document not found: "${key}"`);
    }
    throw new Error(
      `Document retrieval failed for key "${key}": ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (data.length < 28) {
    throw new Error(`Stored document for key "${key}" is too short to be valid ciphertext`);
  }

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const ciphertext = data.subarray(28);

  try {
    const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    throw new Error(
      `Decryption failed for key "${key}". The document may be corrupt or the encryption key may have changed.`,
    );
  }
}
