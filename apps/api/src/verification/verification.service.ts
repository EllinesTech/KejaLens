import { BadRequestException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { createHash } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import {
  writeDocument,
  readDocument,
  deleteDocument,
  headDocument,
} from '../storage/document-store';
import {
  ALLOWED_DOCUMENT_MIMES,
  MAX_DOCUMENT_BYTES,
  assertDocumentSizeWithinLimit,
  assertPrivateStorageKeyOwnedBy,
  sniffDocumentMime,
} from '../storage/document-validation';
import { scanBuffer } from '../storage/clamav-client';
import { buildStorageKey } from '../private-docs/private-docs.service';

/** Task 9.5 — EARB number format validation */
function validateEarb(documentType: string, documentNumber: string): void {
  if (documentType === 'EARB') {
    if (!/^EARB\/\d{4}\/\d{3,6}$/.test(documentNumber)) {
      throw new BadRequestException(
        'Invalid EARB number format. Expected: EARB/YYYY/NNNNN',
      );
    }
  }
}

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // ── Task 9.1 ─────────────────────────────────────────────────────────────

  /**
   * POST /api/v1/verification/submit
   * Accepts either a presigned-URL storageKey or multipart file.
   */
  async submitVerificationDocument(
    userId: string,
    input: {
      documentType: string;
      documentNumber: string;
      issuedBy: string;
      validUntil?: string;
      storageKey?: string;
    },
    file?: {
      buffer: Buffer;
      originalname: string;
      mimetype: string;
      size: number;
    },
  ) {
    // Task 9.5 — validate EARB number format
    validateEarb(input.documentType, input.documentNumber);

    let storageKey: string;
    let mimeType: string;
    let sizeBytes: number;
    let sha256: string;
    let originalFilenameTrunc: string;
    /** Buffer kept for the async ClamAV scan — set on every submit path. */
    let scannedBuffer!: Buffer;

    if (input.storageKey) {
      // Presigned-URL flow: client-supplied private/ key. The key must belong
      // to the requester, and the object is checked by HEAD before download so
      // an oversize object is never buffered in the API process.
      if (!input.storageKey.startsWith('private/')) {
        throw new BadRequestException(
          'storageKey must reference a private/ R2 object issued by private-docs/upload-url.',
        );
      }
      assertPrivateStorageKeyOwnedBy(input.storageKey, userId);
      const head = await headDocument(input.storageKey);
      if (!head) {
        throw new BadRequestException('Referenced storage object not found in private bucket.');
      }
      if (head.sizeBytes > MAX_DOCUMENT_BYTES) {
        await deleteDocument(input.storageKey);
        throw new BadRequestException('Referenced object exceeds the 10 MB limit.');
      }
      // Download object server-side to validate size, MIME, and compute hash.
      const buffer = await readDocument(input.storageKey);
      assertDocumentSizeWithinLimit(buffer.length);
      const sniffed = sniffDocumentMime(buffer);
      if (!sniffed || !ALLOWED_DOCUMENT_MIMES.has(sniffed)) {
        await deleteDocument(input.storageKey);
        throw new BadRequestException('Referenced object failed magic-byte validation.');
      }
      storageKey = input.storageKey;
      mimeType = sniffed;
      sizeBytes = buffer.length;
      sha256 = createHash('sha256').update(buffer).digest('hex');
      originalFilenameTrunc = input.storageKey.slice(0, 64);
      scannedBuffer = buffer;
    } else if (file) {
      // Multipart upload flow — write to R2 private bucket under a structured key.
      assertDocumentSizeWithinLimit(file.size);
      if (!ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
        throw new BadRequestException(`MIME type ${file.mimetype} not allowed`);
      }
      const sniffed = sniffDocumentMime(file.buffer);
      if (!sniffed || !ALLOWED_DOCUMENT_MIMES.has(sniffed)) {
        throw new BadRequestException('File failed magic-byte validation');
      }

      storageKey = buildStorageKey('OTHER', userId, file.originalname);
      sha256 = createHash('sha256').update(file.buffer).digest('hex');
      mimeType = file.mimetype;
      sizeBytes = file.size;
      originalFilenameTrunc = file.originalname.slice(0, 64);
      scannedBuffer = file.buffer;

      await writeDocument(file.buffer, storageKey);
    } else {
      throw new BadRequestException('Provide either a file upload or storageKey');
    }

    const validUntil = input.validUntil ? new Date(input.validUntil) : undefined;

    const doc = await this.prisma.verificationDocument.create({
      data: {
        userId,
        kind: 'OTHER',
        originalFilenameTrunc,
        storageKey,
        storageBackend: storageKey.startsWith('private/') ? 'R2_PRIVATE' : 'FILESYSTEM',
        mimeType,
        sizeBytes,
        sha256,
        status: 'SUBMITTED',
        scanStatus: 'PENDING',
        documentType: input.documentType,
        documentNumber: input.documentNumber,
        issuedBy: input.issuedBy,
        validUntil,
      },
    });

    // Transition user verificationStatus to SUBMITTED
    await this.prisma.user.update({
      where: { id: userId },
      data: { verificationStatus: 'SUBMITTED' },
    });

    // Audit
    await this.audit.log({
      actorUserId: userId,
      action: 'VERIFICATION_SUBMITTED',
      entityType: 'VerificationDocument',
      entityId: doc.id,
    });

    // Notify all Verification Officers
    const officers = await this.prisma.userRoleAssignment.findMany({
      where: { role: 'VERIFICATION_OFFICER' as never },
      select: { userId: true },
    });
    for (const officer of officers) {
      await this.prisma.notification.create({
        data: {
          userId: officer.userId,
          type: 'VERIFICATION_SUBMITTED',
          payload: { documentId: doc.id, submittedBy: userId },
        },
      });
    }

    // Fire ClamAV scan asynchronously on every submit path — including the
    // presigned-key branch, whose buffer is held above — so officers can
    // actually review documents submitted either way.
    {
      const docId = doc.id;
      const fileBuffer = scannedBuffer;
      setImmediate(async () => {
        try {
          const result = await scanBuffer(fileBuffer);
          await this.prisma.verificationDocument.update({
            where: { id: docId },
            data: {
              scanStatus:
                result === 'CLEAN' ? 'CLEAN' : result === 'INFECTED' ? 'INFECTED' : 'FAILED',
            },
          });
        } catch {
          await this.prisma.verificationDocument.update({
            where: { id: docId },
            data: { scanStatus: 'FAILED' },
          });
        }
      });
    }

    return doc;
  }

  // ── Task 9.2 ─────────────────────────────────────────────────────────────

  async approveDocument(officerId: string, documentId: string) {
    const doc = await this.prisma.verificationDocument.findUniqueOrThrow({
      where: { id: documentId },
    });

    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: { status: 'VERIFIED', reviewedBy: officerId, reviewedAt: new Date() },
    });

    await this.prisma.user.update({
      where: { id: doc.userId },
      data: { verificationStatus: 'VERIFIED' },
    });

    // Set isVerified = true for all PUBLISHED listings owned by the user
    await this.prisma.listing.updateMany({
      where: { advertiserId: doc.userId, status: 'PUBLISHED' },
      data: { isVerified: true, verifiedAt: new Date(), verifiedBy: officerId },
    });

    await this.audit.log({
      actorUserId: officerId,
      action: 'VERIFICATION_APPROVED',
      entityType: 'VerificationDocument',
      entityId: documentId,
    });

    await this.prisma.notification.create({
      data: {
        userId: doc.userId,
        type: 'VERIFICATION_APPROVED',
        payload: { documentId },
      },
    });

    return this.prisma.verificationDocument.findUniqueOrThrow({ where: { id: documentId } });
  }

  // ── Task 9.3 ─────────────────────────────────────────────────────────────

  async rejectDocument(officerId: string, documentId: string, reason: string) {
    const doc = await this.prisma.verificationDocument.findUniqueOrThrow({
      where: { id: documentId },
    });

    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: { status: 'REJECTED', reviewedBy: officerId, reviewedAt: new Date(), reviewNote: reason },
    });

    await this.prisma.user.update({
      where: { id: doc.userId },
      data: { verificationStatus: 'REJECTED' },
    });

    await this.audit.log({
      actorUserId: officerId,
      action: 'VERIFICATION_REJECTED',
      entityType: 'VerificationDocument',
      entityId: documentId,
      detailJson: JSON.stringify({ reason }),
    });

    await this.prisma.notification.create({
      data: {
        userId: doc.userId,
        type: 'VERIFICATION_REJECTED',
        payload: { documentId, reason },
      },
    });

    // Best-effort cleanup of the rejected document's private-bucket object so
    // rejected files do not linger in storage. Missing objects and backend
    // errors never fail the rejection itself; legacy filesystem keys are a
    // no-op inside deleteDocument and stay preserved.
    try {
      await deleteDocument(doc.storageKey);
    } catch (err: unknown) {
      this.logger.warn(
        `Failed to delete rejected document object ${doc.storageKey}: ${String(err)}`,
      );
    }

    return this.prisma.verificationDocument.findUniqueOrThrow({ where: { id: documentId } });
  }

  // ── Task 9.4 ─────────────────────────────────────────────────────────────

  async requestMoreInfo(officerId: string, documentId: string, message: string) {
    const doc = await this.prisma.verificationDocument.findUniqueOrThrow({
      where: { id: documentId },
    });

    await this.prisma.verificationDocument.update({
      where: { id: documentId },
      data: {
        status: 'ADDITIONAL_INFO_REQUIRED',
        reviewedBy: officerId,
        reviewedAt: new Date(),
        reviewNote: message,
      },
    });

    await this.prisma.user.update({
      where: { id: doc.userId },
      data: { verificationStatus: 'ADDITIONAL_INFO_REQUIRED' },
    });

    await this.audit.log({
      actorUserId: officerId,
      action: 'VERIFICATION_INFO_REQUESTED',
      entityType: 'VerificationDocument',
      entityId: documentId,
      detailJson: JSON.stringify({ message }),
    });

    await this.prisma.notification.create({
      data: {
        userId: doc.userId,
        type: 'VERIFICATION_INFO_REQUESTED',
        payload: { documentId, message },
      },
    });

    return this.prisma.verificationDocument.findUniqueOrThrow({ where: { id: documentId } });
  }

  // ── Task 9.7 — Scheduled expiry check (daily at 01:00 UTC) ───────────────

  @Cron('0 1 * * *')
  async checkExpiredDocuments() {
    this.logger.log('Running verification expiry check');

    const now = new Date();
    const expired = await this.prisma.verificationDocument.findMany({
      where: {
        status: 'VERIFIED',
        validUntil: { lt: now },
      },
    });

    for (const doc of expired) {
      await this.prisma.verificationDocument.update({
        where: { id: doc.id },
        data: { status: 'EXPIRED' },
      });

      await this.prisma.user.update({
        where: { id: doc.userId },
        data: { verificationStatus: 'EXPIRED' },
      });

      // Set isVerified = false for all PUBLISHED listings
      await this.prisma.listing.updateMany({
        where: { advertiserId: doc.userId, status: 'PUBLISHED' },
        data: { isVerified: false },
      });

      await this.audit.log({
        action: 'VERIFICATION_EXPIRED',
        entityType: 'VerificationDocument',
        entityId: doc.id,
      });

      await this.prisma.notification.create({
        data: {
          userId: doc.userId,
          type: 'VERIFICATION_EXPIRED',
          payload: { documentId: doc.id },
        },
      });
    }

    this.logger.log(`Marked ${expired.length} verification document(s) as expired`);
  }

  // ── Legacy methods kept for backwards compatibility ───────────────────────

  async uploadDocuments(
    userId: string,
    files: { buffer: Buffer; originalname: string; mimetype: string; size: number }[],
  ) {
    if (files.length > 5) {
      throw new BadRequestException('Maximum 5 files per request');
    }

    const pendingCount = await this.prisma.verificationDocument.count({
      where: { userId, deletedAt: null, scanStatus: 'PENDING' },
    });
    if (pendingCount + files.length > 20) {
      throw new BadRequestException('Maximum 20 pending documents per user');
    }

    const created = [];
    for (const file of files) {
      assertDocumentSizeWithinLimit(file.size);
      if (!ALLOWED_DOCUMENT_MIMES.has(file.mimetype)) {
        throw new BadRequestException(`MIME type ${file.mimetype} not allowed`);
      }
      const sniffed = sniffDocumentMime(file.buffer);
      if (!sniffed || !ALLOWED_DOCUMENT_MIMES.has(sniffed)) {
        throw new BadRequestException(`File ${file.originalname} failed magic-byte validation`);
      }

      const storageKey = buildStorageKey('OTHER', userId, file.originalname);
      const sha256 = createHash('sha256').update(file.buffer).digest('hex');
      const originalFilenameTrunc = file.originalname.slice(0, 64);

      await writeDocument(file.buffer, storageKey);

      const doc = await this.prisma.verificationDocument.create({
        data: {
          userId,
          kind: 'OTHER',
          originalFilenameTrunc,
          storageKey,
          storageBackend: 'R2_PRIVATE',
          sizeBytes: file.size,
          mimeType: file.mimetype,
          sha256,
          scanStatus: 'PENDING',
        },
      });

      const docId = doc.id;
      const fileBuffer = file.buffer;
      setImmediate(async () => {
        try {
          const result = await scanBuffer(fileBuffer);
          await this.prisma.verificationDocument.update({
            where: { id: docId },
            data: {
              scanStatus:
                result === 'CLEAN' ? 'CLEAN' : result === 'INFECTED' ? 'INFECTED' : 'FAILED',
            },
          });
        } catch {
          await this.prisma.verificationDocument.update({
            where: { id: docId },
            data: { scanStatus: 'FAILED' },
          });
        }
      });

      created.push(doc);
    }

    return created;
  }

  async submitVerification(userId: string, input: { level: string; documentIds: string[] }) {
    const docs = await this.prisma.verificationDocument.findMany({
      where: { id: { in: input.documentIds }, userId, deletedAt: null },
    });
    if (docs.length !== input.documentIds.length) {
      throw new ForbiddenException('Some documents not found or not owned by user');
    }

    const initialStatus =
      input.level === 'OWNERSHIP' || input.level === 'AUTHORITY'
        ? 'OWNERSHIP_PENDING'
        : 'IDENTITY_VERIFIED';

    const record = await this.prisma.verificationRecord.create({
      data: {
        subjectUserId: userId,
        level: input.level as never,
        status: initialStatus as never,
        evidenceDocumentIds: input.documentIds,
      },
    });

    await this.prisma.verificationEvent.create({
      data: {
        recordId: record.id,
        actorId: userId,
        fromStatus: 'UNVERIFIED',
        toStatus: initialStatus as never,
      },
    });

    await this.prisma.verificationDocument.updateMany({
      where: { id: { in: input.documentIds } },
      data: { recordId: record.id },
    });

    return record;
  }
}
