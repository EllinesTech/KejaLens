/**
 * PrivateDocsService
 *
 * Handles secure upload, retrieval, replacement, deletion, and audit logging
 * for all private verification documents:
 *   - Identity documents (National ID, Passport)
 *   - Property ownership documents (Title Deed, Land Sale Agreement)
 *   - Agent/EARB certificates
 *   - Agency licences
 *   - Power of Attorney
 *   - Other sensitive files
 *
 * Storage backend: Cloudflare R2 private bucket (`private/...` keys).
 * Access: short-lived presigned GET URLs generated server-side only, after an
 * owner-or-privileged-role permission check; TTL is hard-capped at 900 s.
 * Replacement: soft-delete via `supersededAt` (no physical object delete).
 * Deletion: admin-only hard delete that also removes the R2 object for
 * non-legacy keys.
 */

import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import {
  writeDocument,
  readDocument,
  getPresignedDocumentUrl,
  getPresignedUploadUrl,
  deleteDocument,
  documentExists,
  headDocument,
  listPrivateDocumentKeys,
} from '../storage/document-store';
import {
  ALLOWED_DOCUMENT_MIMES,
  MAX_DOCUMENT_BYTES,
  assertDocumentSizeWithinLimit,
  assertPrivateStorageKeyOwnedBy,
  sniffDocumentMime,
} from '../storage/document-validation';
import { scanBuffer } from '../storage/clamav-client';

// ── Validation constants ──────────────────────────────────────────────────────

/** DocumentKind → structured R2 path prefix */
const KIND_PREFIX: Record<string, string> = {
  NATIONAL_ID: 'identity',
  PASSPORT: 'identity',
  TITLE_DEED: 'ownership',
  LAND_SALE_AGREEMENT: 'ownership',
  POWER_OF_ATTORNEY: 'ownership',
  AGENCY_LICENSE: 'agency',
  EARB_CERTIFICATE: 'agent',
  OTHER: 'other',
  /** Payment screenshots share the private bucket under private/payments/. */
  PAYMENT_SCREENSHOT: 'payments',
};

/** Build a private R2 storage key: private/{kindPrefix}/{userId}/{ts}-{filename}. */
export function buildStorageKey(
  documentKind: string,
  userId: string,
  originalname: string,
): string {
  const prefix = KIND_PREFIX[documentKind] ?? 'other';
  const ts = Date.now();
  // Sanitise filename: strip path traversal, limit length, keep extension
  const safe = originalname.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
  return `private/${prefix}/${userId}/${ts}-${safe}`;
}

// ── Signed URL TTL ────────────────────────────────────────────────────────────

/** Extract the embedded millisecond upload timestamp from a private/ key. */
function parseStorageKeyTimestamp(key: string): number | null {
  const filename = key.split('/').pop() ?? '';
  const match = /^(\d{13})-/.exec(filename);
  return match ? parseInt(match[1], 10) : null;
}

/** Signed GET TTL from SIGNED_URL_TTL_SECONDS, hard-capped at 900 s. */
export function getSignedUrlTtl(): number {
  const raw = process.env.SIGNED_URL_TTL_SECONDS;
  const parsed = raw ? parseInt(raw, 10) : NaN;
  // Hard cap at 900 s (15 minutes).
  return !isNaN(parsed) && parsed > 0 ? Math.min(parsed, 900) : 900;
}

// ── Service ───────────────────────────────────────────────────────────────────

export interface PrivateDocUploadMetadata {
  documentType?: string;
  documentNumber?: string;
  issuedBy?: string;
  validUntil?: string;
}

@Injectable()
export class PrivateDocsService {
  private readonly logger = new Logger(PrivateDocsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ── Upload ────────────────────────────────────────────────────────────────

  /**
   * Upload a private document buffer (multipart path).
   * Validates MIME type (PDF, JPEG, PNG, WebP) and size (≤ 10 MB), writes to
   * the R2 private bucket, records metadata in DB, supersedes prior documents
   * of the same kind, and fires the async ClamAV scan.
   * Returns only { id, storageKey, status } — never a signed GET URL.
   */
  async uploadDocument(
    userId: string,
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    documentKind: string,
    opts?: PrivateDocUploadMetadata,
  ) {
    const { buffer, sha256, mimeType } = this.validateBuffer(file);

    const storageKey = buildStorageKey(documentKind, userId, file.originalname);
    await writeDocument(buffer, storageKey);

    const doc = await this.persistDocument(userId, documentKind, {
      storageKey,
      originalFilenameTrunc: file.originalname.slice(0, 64),
      mimeType,
      sizeBytes: file.size,
      sha256,
      opts,
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'PRIVATE_DOC_UPLOADED',
      entityType: 'VerificationDocument',
      entityId: doc.id,
      detailJson: JSON.stringify({
        documentKind,
        storageKey,
        sizeBytes: file.size,
        sha256,
        outcome: 'SUCCESS',
      }),
    });

    this.scheduleClamAVScan(doc.id, buffer);

    return { id: doc.id, storageKey: doc.storageKey, status: doc.status };
  }

  /**
   * Generate a presigned PUT URL so a client can upload directly to R2.
   * The caller must PUT the file to the URL and then POST private-docs/confirm
   * with the returned storageKey. Never returns a signed GET URL.
   */
  async requestUploadUrl(
    userId: string,
    documentKind: string,
    originalname: string,
    contentType: string,
  ) {
    if (!ALLOWED_DOCUMENT_MIMES.has(contentType)) {
      throw new BadRequestException(
        `Content type not allowed. Permitted: ${[...ALLOWED_DOCUMENT_MIMES].join(', ')}`,
      );
    }
    const storageKey = buildStorageKey(documentKind, userId, originalname);
    const presignedUrl = await getPresignedUploadUrl(storageKey, contentType);

    await this.audit.log({
      actorUserId: userId,
      action: 'PRIVATE_DOC_UPLOAD_URL_ISSUED',
      entityType: 'VerificationDocument',
      entityId: storageKey,
      detailJson: JSON.stringify({ documentKind, storageKey, outcome: 'SUCCESS' }),
    });

    // R2 presigned PUT URLs do not support ContentLengthRange conditions
    // (R2 does not implement presigned POST). The size cap is enforced
    // server-side when the client calls confirm: a HeadObject check rejects
    // the object before downloading if sizeBytes > MAX_DOCUMENT_BYTES.
    // maxSizeBytes is returned here so the client can enforce the limit
    // client-side before uploading.
    return { storageKey, presignedUrl, maxSizeBytes: MAX_DOCUMENT_BYTES };
  }

  /**
   * Confirm a presigned PUT upload: verifies the object exists in R2,
   * re-validates size and MIME/magic bytes server-side on the downloaded
   * buffer, computes sha256, persists the VerificationDocument row with
   * storageBackend R2_PRIVATE and fires the async ClamAV scan — exactly like
   * the multipart path.
   */
  async confirmUpload(
    userId: string,
    storageKey: string,
    metadata: PrivateDocUploadMetadata & {
      documentKind?: string;
      originalname?: string;
      contentType?: string;
    },
  ) {
    if (!storageKey.startsWith('private/')) {
      throw new BadRequestException(
        'Only private/ storage keys issued by private-docs/upload-url can be confirmed.',
      );
    }

    // The key's user segment must match the requester: another user's private
    // object must never be adoptable into a document the requester owns.
    assertPrivateStorageKeyOwnedBy(storageKey, userId);

    // Head the object first: existence and content length without downloading.
    const head = await headDocument(storageKey);
    if (!head) {
      throw new NotFoundException('Uploaded object not found in private storage.');
    }
    if (head.sizeBytes > MAX_DOCUMENT_BYTES) {
      await this.discardRejectedObject(storageKey);
      throw new BadRequestException('Uploaded object exceeds the 10 MB limit.');
    }

    const buffer = await readDocument(storageKey);
    const sniffed = sniffDocumentMime(buffer);
    const declaredMime = metadata.contentType ?? sniffed ?? 'application/octet-stream';

    let sha256: string;
    let mimeType: string;
    try {
      ({ sha256, mimeType } = this.validateBuffer({
        buffer,
        originalname: metadata.originalname ?? storageKey.split('/').pop() ?? 'document',
        mimetype: declaredMime,
        size: buffer.length,
      }));
    } catch (err) {
      await this.discardRejectedObject(storageKey);
      throw err;
    }

    const documentKind = metadata.documentKind ?? 'OTHER';
    const doc = await this.persistDocument(userId, documentKind, {
      storageKey,
      originalFilenameTrunc: (metadata.originalname ?? storageKey).slice(0, 64),
      mimeType,
      sizeBytes: buffer.length,
      sha256,
      opts: metadata,
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'PRIVATE_DOC_UPLOADED',
      entityType: 'VerificationDocument',
      entityId: doc.id,
      detailJson: JSON.stringify({
        documentKind,
        storageKey,
        sizeBytes: buffer.length,
        sha256,
        source: 'PRESIGNED_CONFIRM',
        outcome: 'SUCCESS',
      }),
    });

    this.scheduleClamAVScan(doc.id, buffer);

    return { id: doc.id, storageKey: doc.storageKey, status: doc.status };
  }

  // ── Validation / persistence helpers ──────────────────────────────────────

  /** Enforce size, declared MIME and magic-byte agreement; returns normalised fields. */
  private validateBuffer(file: {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
  }): { buffer: Buffer; sha256: string; mimeType: string } {
    assertDocumentSizeWithinLimit(file.size);
    if (!ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
      throw new BadRequestException(
        `File type not allowed. Permitted: ${[...ALLOWED_DOCUMENT_MIMES].join(', ')}`,
      );
    }
    const sniffed = sniffDocumentMime(file.buffer);
    if (!sniffed || !ALLOWED_DOCUMENT_MIMES.has(sniffed) || sniffed !== file.mimetype) {
      throw new BadRequestException('File failed magic-byte validation.');
    }
    return {
      buffer: file.buffer,
      sha256: createHash('sha256').update(file.buffer).digest('hex'),
      mimeType: sniffed,
    };
  }

  /** Create the VerificationDocument row (R2_PRIVATE) and supersede prior docs of the same kind. */
  private async persistDocument(
    userId: string,
    documentKind: string,
    data: {
      storageKey: string;
      originalFilenameTrunc: string;
      mimeType: string;
      sizeBytes: number;
      sha256: string;
      opts?: PrivateDocUploadMetadata;
    },
  ) {
    const doc = await this.prisma.verificationDocument.create({
      data: {
        userId,
        kind: documentKind as never,
        originalFilenameTrunc: data.originalFilenameTrunc,
        storageKey: data.storageKey,
        storageBackend: 'R2_PRIVATE',
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        sha256: data.sha256,
        status: 'SUBMITTED',
        scanStatus: 'PENDING',
        documentType: data.opts?.documentType,
        documentNumber: data.opts?.documentNumber,
        issuedBy: data.opts?.issuedBy,
        validUntil: data.opts?.validUntil ? new Date(data.opts.validUntil) : undefined,
      },
    });

    await this.supersedePriorDocuments(userId, documentKind, doc.id);

    return doc;
  }

  /** Mark prior non-deleted documents of the same kind for this user as superseded. */
  private async supersedePriorDocuments(
    userId: string,
    documentKind: string,
    newDocumentId: string,
  ): Promise<void> {
    const prior = await this.prisma.verificationDocument.findMany({
      where: {
        userId,
        kind: documentKind as never,
        deletedAt: null,
        supersededAt: null,
        id: { not: newDocumentId },
      },
      select: { id: true, storageKey: true },
    });
    if (prior.length === 0) return;

    await this.prisma.verificationDocument.updateMany({
      where: { id: { in: prior.map((d) => d.id) } },
      data: { supersededAt: new Date() },
    });

    for (const doc of prior) {
      await this.audit.log({
        actorUserId: userId,
        action: 'PRIVATE_DOC_SUPERSEDED',
        entityType: 'VerificationDocument',
        entityId: doc.id,
        detailJson: JSON.stringify({
          storageKey: doc.storageKey,
          replacedByDocumentId: newDocumentId,
          outcome: 'SUCCESS',
        }),
      });
    }
  }

  /**
   * Delete a presigned-upload object rejected at validation time so rejected
   * uploads never linger in the private bucket as unreferenced orphans.
   */
  private async discardRejectedObject(storageKey: string): Promise<void> {
    try {
      await deleteDocument(storageKey);
    } catch (err) {
      this.logger.warn(`Failed to discard rejected object ${storageKey}: ${err}`);
    }
  }

  /** Fire the async ClamAV scan exactly like the legacy multipart path. */
  private scheduleClamAVScan(docId: string, buffer: Buffer): void {
    setImmediate(async () => {
      try {
        const result = await scanBuffer(buffer);
        const scanStatus =
          result === 'CLEAN' ? 'CLEAN' : result === 'INFECTED' ? 'INFECTED' : 'FAILED';
        await this.prisma.verificationDocument.update({
          where: { id: docId },
          data: { scanStatus },
        });
      } catch {
        await this.prisma.verificationDocument.update({
          where: { id: docId },
          data: { scanStatus: 'FAILED' },
        });
      }
    });
  }

  // ── Retrieval ─────────────────────────────────────────────────────────────

  /**
   * Issue a short-lived presigned GET URL for a private document.
   * Permission check: requester must own the document OR have
   * ADMIN/VERIFICATION_OFFICER role. Legacy filesystem documents and missing
   * R2 objects yield NotFoundException; every denial writes an audit entry.
   */
  async getSignedDownloadUrl(
    requesterId: string,
    requesterRoles: string[],
    documentId: string,
  ): Promise<{ url: string; expiresInSeconds: number }> {
    const doc = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });

    if (!doc || doc.deletedAt) {
      await this.audit.log({
        actorUserId: requesterId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({ reason: 'NOT_FOUND', outcome: 'DENIED' }),
      });
      throw new NotFoundException('Document not found.');
    }

    const isOwner = doc.userId === requesterId;
    const isPrivileged =
      requesterRoles.includes('ADMIN') || requesterRoles.includes('VERIFICATION_OFFICER');

    if (!isOwner && !isPrivileged) {
      await this.audit.log({
        actorUserId: requesterId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({ reason: 'FORBIDDEN', outcome: 'DENIED' }),
      });
      throw new ForbiddenException('You do not have permission to access this document.');
    }

    // Legacy filesystem keys cannot produce presigned URLs
    if (doc.storageBackend === 'FILESYSTEM') {
      await this.audit.log({
        actorUserId: requesterId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({ reason: 'LEGACY_KEY', outcome: 'DENIED' }),
      });
      throw new NotFoundException(
        'This document is stored in legacy format and must be migrated before it can be downloaded.',
      );
    }

    // Check object still exists in R2
    const exists = await documentExists(doc.storageKey);
    if (!exists) {
      await this.audit.log({
        actorUserId: requesterId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({
          reason: 'OBJECT_MISSING',
          storageKey: doc.storageKey,
          outcome: 'DENIED',
        }),
      });
      throw new NotFoundException('Document object not found in storage.');
    }

    const ttl = getSignedUrlTtl();
    const url = await getPresignedDocumentUrl(doc.storageKey, ttl);

    await this.audit.log({
      actorUserId: requesterId,
      action: 'PRIVATE_DOC_DOWNLOAD_URL_ISSUED',
      entityType: 'VerificationDocument',
      entityId: documentId,
      detailJson: JSON.stringify({
        documentKind: doc.kind,
        storageKey: doc.storageKey,
        ttlSeconds: ttl,
        outcome: 'SUCCESS',
      }),
    });

    await this.prisma.documentAccessLog.create({
      data: { documentId: doc.id, actorId: requesterId, action: 'DOWNLOAD_URL_ISSUED' },
    });

    return { url, expiresInSeconds: ttl };
  }

  // ── Deletion ──────────────────────────────────────────────────────────────

  /**
   * Soft-delete (replace): marks the document as superseded.
   * Does NOT delete the R2 object.
   */
  async supersede(userId: string, requesterRoles: string[], documentId: string) {
    const doc = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });

    if (!doc || doc.deletedAt) {
      throw new NotFoundException('Document not found.');
    }

    const isOwner = doc.userId === userId;
    const isPrivileged =
      requesterRoles.includes('ADMIN') || requesterRoles.includes('VERIFICATION_OFFICER');

    if (!isOwner && !isPrivileged) {
      await this.audit.log({
        actorUserId: userId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({ reason: 'FORBIDDEN', outcome: 'DENIED' }),
      });
      throw new ForbiddenException('You do not have permission to supersede this document.');
    }

    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: { supersededAt: new Date() },
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'PRIVATE_DOC_SUPERSEDED',
      entityType: 'VerificationDocument',
      entityId: documentId,
      detailJson: JSON.stringify({ storageKey: doc.storageKey, outcome: 'SUCCESS' }),
    });

    return { id: documentId, superseded: true };
  }

  /**
   * Hard-delete: admin-only. Marks the row deletedAt (kept for audit) and
   * removes the R2 object for non-legacy keys only.
   */
  async hardDelete(adminId: string, adminRoles: string[], documentId: string) {
    if (!adminRoles.includes('ADMIN')) {
      await this.audit.log({
        actorUserId: adminId,
        action: 'PRIVATE_DOC_ACCESS_DENIED',
        entityType: 'VerificationDocument',
        entityId: documentId,
        detailJson: JSON.stringify({ reason: 'NOT_ADMIN', outcome: 'DENIED' }),
      });
      throw new ForbiddenException('Hard delete requires ADMIN role.');
    }

    const doc = await this.prisma.verificationDocument.findUnique({
      where: { id: documentId },
    });

    if (!doc || doc.deletedAt) {
      throw new NotFoundException('Document not found.');
    }

    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: { deletedAt: new Date() },
    });

    // Delete the R2 object; legacy filesystem files are never removed here.
    if (doc.storageBackend !== 'FILESYSTEM') {
      try {
        await deleteDocument(doc.storageKey);
      } catch (err) {
        this.logger.warn(`R2 delete for key ${doc.storageKey} failed: ${err}`);
      }
    }

    await this.audit.log({
      actorUserId: adminId,
      action: 'PRIVATE_DOC_HARD_DELETED',
      entityType: 'VerificationDocument',
      entityId: documentId,
      detailJson: JSON.stringify({ storageKey: doc.storageKey, outcome: 'SUCCESS' }),
    });

    return { id: documentId, deleted: true };
  }

  /**
   * Daily sweep of the private bucket for orphaned objects: `private/` keys no
   * VerificationDocument or Payment row references, uploaded more than 24h ago
   * (presigned uploads still awaiting confirmation are younger than that).
   * Never deletes legacy filesystem records or referenced R2 objects.
   */
  @Cron('0 3 * * *')
  async sweepOrphanedPrivateObjects(): Promise<{ scanned: number; deleted: number }> {
    const keys = await listPrivateDocumentKeys();
    const referenced = new Set<string>();

    const documents = await this.prisma.verificationDocument.findMany({
      where: { storageBackend: 'R2_PRIVATE' },
      select: { storageKey: true },
    });
    for (const doc of documents) referenced.add(doc.storageKey);

    const payments = await this.prisma.payment.findMany({
      where: { screenshotKey: { not: null } },
      select: { screenshotKey: true },
    });
    for (const payment of payments) {
      if (payment.screenshotKey) referenced.add(payment.screenshotKey);
    }

    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    let deleted = 0;
    for (const key of keys) {
      if (referenced.has(key)) continue;
      const uploadedAt = parseStorageKeyTimestamp(key);
      if (uploadedAt === null || uploadedAt > cutoff) continue;
      try {
        await deleteDocument(key);
        deleted += 1;
      } catch (err) {
        this.logger.warn(`Orphan sweep failed to delete ${key}: ${err}`);
      }
    }

    if (deleted > 0) {
      await this.audit.log({
        action: 'PRIVATE_DOC_ORPHAN_SWEEP',
        entityType: 'VerificationDocument',
        entityId: 'private-bucket-sweep',
        detailJson: JSON.stringify({ scanned: keys.length, deleted, outcome: 'SUCCESS' }),
      });
    }

    return { scanned: keys.length, deleted };
  }
}
