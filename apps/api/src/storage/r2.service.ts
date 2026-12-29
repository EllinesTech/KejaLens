import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuidv4 } from 'uuid';

/** Allowed MIME types by category. */
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_DOCUMENT_TYPES = ['application/pdf'];
const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOCUMENT_TYPES];

/** Size limits in bytes. */
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Placeholder shown when a listing has no cover image or the public base URL
 * is unconfigured. Single source of truth for every public read path.
 */
export const FALLBACK_COVER_IMAGE = '/images/properties/modern-house.jpg';

function getClient(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'R2 credentials not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.',
    );
  }

  return new S3Client({
    region: 'auto',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });
}

function validateFile(buffer: Buffer, contentType: string): void {
  if (!ALLOWED_TYPES.includes(contentType)) {
    throw new BadRequestException(
      `File type not allowed. Permitted types: ${ALLOWED_TYPES.join(', ')}`,
    );
  }
  const isImage = ALLOWED_IMAGE_TYPES.includes(contentType);
  const limit = isImage ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
  if (buffer.length > limit) {
    const limitMb = limit / (1024 * 1024);
    throw new BadRequestException(
      `File exceeds the ${limitMb} MB limit for ${isImage ? 'images' : 'documents'}.`,
    );
  }
}

@Injectable()
export class R2Service {
  private readonly logger = new Logger(R2Service.name);

  /**
   * Upload a file to R2.
   * Returns the UUID-based object key (never the original filename).
   */
  async uploadFile(
    buffer: Buffer,
    contentType: string,
    folder = 'uploads',
  ): Promise<string> {
    validateFile(buffer, contentType);

    const ext = contentType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'bin';
    const key = `${folder}/${uuidv4()}.${ext}`;
    const bucket = process.env.R2_BUCKET_NAME;

    if (!bucket) {
      throw new Error('R2_BUCKET_NAME is not configured.');
    }

    const client = getClient();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      }),
    );

    this.logger.log(`Uploaded object: ${key}`);
    return key;
  }

  /**
   * Open an R2 object for streamed reading. Post-upload ClamAV scanning uses
   * this so multi-hundred-megabyte media objects are never buffered whole in
   * memory: the caller consumes the returned async iterable chunk by chunk.
   */
  async openObjectStream(key: string): Promise<{
    stream: AsyncIterable<Buffer | Uint8Array>;
    destroy?: () => void;
  }> {
    const bucket = process.env.R2_BUCKET_NAME;
    if (!bucket) throw new Error('R2_BUCKET_NAME is not configured.');

    const client = getClient();
    const response = (await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    )) as {
      Body?:
        | (AsyncIterable<Buffer | Uint8Array> & { destroy?: () => void })
        | undefined;
    };

    const body = response?.Body;
    if (!body) throw new Error(`Object ${key} has no body.`);

    return { stream: body, destroy: () => body.destroy?.() };
  }

  /**
   * Delete a file from R2 by its object key.
   */
  async deleteFile(key: string): Promise<void> {
    const bucket = process.env.R2_BUCKET_NAME;
    if (!bucket) throw new Error('R2_BUCKET_NAME is not configured.');

    const client = getClient();
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    this.logger.log(`Deleted object: ${key}`);
  }

  /**
   * Generate a pre-signed GET URL for temporary access to a private object.
   */
  async getSignedUrl(key: string, expirySeconds = 3600): Promise<string> {
    const bucket = process.env.R2_BUCKET_NAME;
    if (!bucket) throw new Error('R2_BUCKET_NAME is not configured.');

    const client = getClient();
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    return getSignedUrl(client, command, { expiresIn: expirySeconds });
  }

  /**
   * Resolve a storage key to its full public URL.
   *
   * - If key already starts with http/https, return it unchanged (no double-prefix).
   * - If key starts with '/' (local static path), return it unchanged.
   * - If R2_PUBLIC_BASE_URL is not configured, return the fallback or throw.
   * - Otherwise prepend the configured base URL.
   *
   * Use this wherever raw storageKey values from the database may be returned
   * to the frontend; private documents keep their presigned-URL paths.
   */
  resolvePublicImageUrl(key: string, fallback?: string): string {
    if (!key) return fallback ?? key;
    // Already a full URL or a local static asset — return as-is.
    if (key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/')) {
      return key;
    }
    const base = process.env.R2_PUBLIC_BASE_URL;
    // Treat a malformed base (missing scheme, empty after trim) as unconfigured
    // rather than silently emitting an invalid URL.
    const isUsableBase = typeof base === 'string' && /^https?:\/\//.test(base.trim());
    if (!isUsableBase) {
      if (fallback !== undefined) return fallback;
      throw new Error('R2_PUBLIC_BASE_URL is not configured.');
    }
    return `${base.trim().replace(/\/+$/, '')}/${key}`;
  }

  /**
   * Generate a pre-signed GET URL for temporary read access (task 18.4 alias).
   * Default TTL is 15 minutes (900 s).
   */
  async getPresignedGetUrl(storageKey: string, ttlSeconds = 900): Promise<string> {
    return this.getSignedUrl(storageKey, ttlSeconds);
  }

  /**
   * Generate a pre-signed PUT URL so a client can upload directly to R2.
   */
  async getPresignedPutUrl(
    key: string,
    contentType: string,
    expirySeconds = 600,
  ): Promise<string> {
    const bucket = process.env.R2_BUCKET_NAME;
    if (!bucket) throw new Error('R2_BUCKET_NAME is not configured.');

    const client = getClient();
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    });
    return getSignedUrl(client, command, { expiresIn: expirySeconds });
  }

  /**
   * Check whether an object exists in R2 (HEAD request).
   * Returns true if the object exists, false if it does not (404).
   */
  async objectExists(key: string): Promise<boolean> {
    const bucket = process.env.R2_BUCKET_NAME;
    if (!bucket) throw new Error('R2_BUCKET_NAME is not configured.');

    const client = getClient();
    try {
      await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      return true;
    } catch (err: unknown) {
      const code = (err as { name?: string })?.name;
      if (code === 'NotFound' || code === 'NoSuchKey') return false;
      throw err;
    }
  }
}
