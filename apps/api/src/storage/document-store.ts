/**
 * document-store.ts
 *
 * Abstraction layer for private document storage.
 *
 * Phase 2 routing rule:
 *   - Keys starting with `private/` address the Cloudflare R2 private bucket
 *     (S3-compatible API, presigned GET/PUT URLs, server-side downloads).
 *   - Every other key is legacy: a 32-char hex filename, an absolute filesystem
 *     path, or a `payments/...` screenshot key written before Phase 2. Legacy
 *     keys keep resolving to the AES-256-GCM encrypted local filesystem so
 *     unmigrated callers and existing records cannot regress.
 *
 * Missing objects never surface as raw S3 errors: reads/heads map S3
 * NoSuchKey/NotFound (and filesystem ENOENT) to `DocumentNotFoundError` /
 * `false` so HTTP layers can answer 404 rather than 500.
 */

import * as fs from 'fs';
import * as path from 'path';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { getEnv } from '../config/env';

// ── Legacy filesystem constants ───────────────────────────────────────────────

/** Resolved lazily so tests/runtime can point the legacy store elsewhere. */
function legacyStorageBase(): string {
  return process.env.DOCUMENT_STORAGE_PATH ?? '/var/kejalens/documents';
}

/**
 * Resolve the on-disk path for a legacy filesystem key.
 * Absolute-path keys (pre-Phase-2 records) address the file directly; every
 * other legacy key joins the storage base. The distinction is explicit so
 * absolute keys never depend on POSIX path.join discarding the base.
 */
function legacyFilePath(key: string): string {
  return path.isAbsolute(key) ? key : path.join(legacyStorageBase(), key);
}

// ── Errors ────────────────────────────────────────────────────────────────────

/** Raised when a requested document object does not exist in its backend. */
export class DocumentNotFoundError extends Error {
  constructor(key: string) {
    super(`Document not found in storage: ${key}`);
    this.name = 'DocumentNotFoundError';
  }
}

/** True when an S3 error represents a missing object rather than a failure. */
function isS3NotFound(err: unknown): boolean {
  const e = err as { name?: string; $metadata?: { httpStatusCode?: number } };
  return (
    e?.name === 'NotFound' ||
    e?.name === 'NoSuchKey' ||
    e?.$metadata?.httpStatusCode === 404
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getPrivateClient(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'R2 credentials not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY).',
    );
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function getPrivateBucket(): string {
  const bucket = process.env.R2_PRIVATE_BUCKET_NAME;
  if (!bucket) throw new Error('R2_PRIVATE_BUCKET_NAME is not configured.');
  return bucket;
}

/**
 * True when a storage key is a legacy filesystem key: an absolute path, a
 * 32-char hex filename, or a pre-Phase-2 `payments/...` screenshot key.
 * Every new R2 key starts with `private/`.
 */
function isLegacyKey(key: string): boolean {
  return (
    key.startsWith('/') ||
    /^[0-9a-f]{32}$/.test(key) ||
    key.startsWith('payments/')
  );
}

function isPrivateKey(key: string): boolean {
  return key.startsWith('private/');
}

// ── Writes ────────────────────────────────────────────────────────────────────

/**
 * Persist a document buffer.
 *
 * `private/...` keys are uploaded to the R2 private bucket; every other key is
 * written through the legacy AES-256-GCM encrypted filesystem writer so
 * unmigrated callers keep their existing behaviour.
 */
export async function writeDocument(buf: Buffer, key: string): Promise<void> {
  if (isPrivateKey(key)) {
    const client = getPrivateClient();
    const bucket = getPrivateBucket();

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buf,
        ContentType: 'application/octet-stream',
      }),
    );
    return;
  }

  await writeDocumentFs(buf, key);
}

// ── Reads ─────────────────────────────────────────────────────────────────────

/**
 * Read a document buffer.
 * Legacy keys decrypt from DOCUMENT_STORAGE_PATH; private keys download from R2.
 */
export async function readDocument(key: string): Promise<Buffer> {
  if (isLegacyKey(key)) {
    return readDocumentFs(key);
  }

  const client = getPrivateClient();
  const bucket = getPrivateBucket();

  let response: { Body?: unknown };
  try {
    response = (await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    )) as { Body?: unknown };
  } catch (err: unknown) {
    if (isS3NotFound(err)) throw new DocumentNotFoundError(key);
    throw err;
  }

  const body = response?.Body;
  if (!body) throw new DocumentNotFoundError(key);

  // Collect the stream into a buffer
  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Buffer | Uint8Array>) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const buf = Buffer.concat(chunks);
  if (buf.length === 0) throw new DocumentNotFoundError(key);
  return buf;
}

// ── Deletion / existence ──────────────────────────────────────────────────────

/**
 * Delete a document from R2. Legacy filesystem documents are never removed by
 * this function (Phase 2 must not delete unmigrated records); a missing R2
 * object is treated as already-deleted rather than an error.
 */
export async function deleteDocument(key: string): Promise<void> {
  if (isLegacyKey(key)) return;

  const client = getPrivateClient();
  const bucket = getPrivateBucket();

  try {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
  } catch (err: unknown) {
    if (isS3NotFound(err)) return;
    throw err;
  }
}

/**
 * Fetch object metadata (size, content type) without downloading the body.
 * Returns null when the object is absent so callers can reject oversize or
 * missing objects *before* buffering them in memory.
 */
export async function headDocument(
  key: string,
): Promise<{ sizeBytes: number; contentType?: string } | null> {
  if (isLegacyKey(key)) {
    try {
      const stat = await fs.promises.stat(legacyFilePath(key));
      return { sizeBytes: stat.size };
    } catch {
      return null;
    }
  }

  const client = getPrivateClient();
  const bucket = getPrivateBucket();

  try {
    const head = (await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    )) as { ContentLength?: number; ContentType?: string };
    if (typeof head?.ContentLength !== 'number') return null;
    return { sizeBytes: head.ContentLength, contentType: head.ContentType };
  } catch (err: unknown) {
    if (isS3NotFound(err)) return null;
    throw err;
  }
}

/**
 * List every key currently stored under `private/` in the R2 bucket.
 * Used by the orphan sweep; legacy filesystem keys are never listed.
 */
export async function listPrivateDocumentKeys(): Promise<string[]> {
  const client = getPrivateClient();
  const bucket = getPrivateBucket();

  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const page = (await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: 'private/',
        ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
      }),
    )) as { Contents?: { Key?: string }[]; NextContinuationToken?: string; IsTruncated?: boolean };

    for (const item of page?.Contents ?? []) {
      if (item?.Key) keys.push(item.Key);
    }
    continuationToken = page?.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);

  return keys;
}

/**
 * Check whether a document exists in its backend.
 * Returns false for absent objects (legacy or R2); never throws for missing files.
 */
export async function documentExists(key: string): Promise<boolean> {
  if (isLegacyKey(key)) {
    try {
      await fs.promises.access(legacyFilePath(key));
      return true;
    } catch {
      return false;
    }
  }

  const client = getPrivateClient();
  const bucket = getPrivateBucket();

  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch (err: unknown) {
    if (isS3NotFound(err)) return false;
    throw err;
  }
}

// ── Presigned URLs (private bucket only) ──────────────────────────────────────

/**
 * Generate a presigned GET URL for a private document.
 * TTL defaults to 15 minutes (900 s) — the maximum allowed by the spec.
 * Throws for legacy filesystem keys: they can never be presigned.
 */
export async function getPresignedDocumentUrl(
  key: string,
  ttlSeconds = 900,
): Promise<string> {
  if (isLegacyKey(key)) {
    throw new Error(
      `Legacy document key "${key}" cannot produce a presigned URL. ` +
        'Migrate the document to R2 first.',
    );
  }

  const client = getPrivateClient();
  const bucket = getPrivateBucket();
  const command = new GetObjectCommand({ Bucket: bucket, Key: key });
  return getSignedUrl(client, command, { expiresIn: ttlSeconds });
}

/**
 * Generate a presigned PUT URL so a client can upload directly to R2.
 * TTL defaults to 10 minutes. Throws for legacy keys.
 */
export async function getPresignedUploadUrl(
  key: string,
  contentType: string,
  ttlSeconds = 600,
): Promise<string> {
  if (isLegacyKey(key)) {
    throw new Error(
      `Legacy document key "${key}" cannot produce a presigned URL. ` +
        'New uploads must use private/ storage keys.',
    );
  }

  const client = getPrivateClient();
  const bucket = getPrivateBucket();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(client, command, { expiresIn: ttlSeconds });
}

// ── Legacy filesystem writer (pre-Phase 2 behaviour, preserved verbatim) ────

export async function writeDocumentFs(buf: Buffer, key: string): Promise<void> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
  const encrypted = Buffer.concat([cipher.update(buf), cipher.final()]);
  const tag = cipher.getAuthTag();
  const output = Buffer.concat([iv, tag, encrypted]);

  const filePath = legacyFilePath(key);
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  await fs.promises.writeFile(filePath, output);
}

// ── Legacy filesystem reader ──────────────────────────────────────────────────

async function readDocumentFs(key: string): Promise<Buffer> {
  const env = getEnv();
  const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
  const filePath = legacyFilePath(key);

  let data: Buffer;
  try {
    data = await fs.promises.readFile(filePath);
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'ENOENT') {
      throw new DocumentNotFoundError(key);
    }
    throw err;
  }

  const iv = data.subarray(0, 12);
  const tag = data.subarray(12, 28);
  const encrypted = data.subarray(28);

  const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}
