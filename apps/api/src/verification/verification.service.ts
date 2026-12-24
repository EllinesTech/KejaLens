import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { writeDocument } from '../storage/document-store';
import { scanBuffer } from '../storage/clamav-client';

const ALLOWED_MIMES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const MAGIC_BYTES: { mime: string; magic: Buffer }[] = [
  { mime: 'application/pdf', magic: Buffer.from('%PDF') },
  { mime: 'image/jpeg', magic: Buffer.from([0xff, 0xd8, 0xff]) },
  { mime: 'image/png', magic: Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
  { mime: 'image/webp', magic: Buffer.from('RIFF') },
];

function sniffMime(buf: Buffer): string | null {
  for (const { mime, magic } of MAGIC_BYTES) {
    if (buf.subarray(0, magic.length).equals(magic)) return mime;
  }
  return null;
}

@Injectable()
export class VerificationService {
  constructor(private readonly prisma: PrismaService) {}

  async uploadDocuments(
    userId: string,
    files: { buffer: Buffer; originalname: string; mimetype: string; size: number }[],
  ) {
    if (files.length > 5) {
      throw new BadRequestException('Maximum 5 files per request');
    }

    const pendingCount = await this.prisma.verificationDocument.count({
      where: { ownerId: userId, deletedAt: null, scanStatus: 'PENDING' },
    });
    if (pendingCount + files.length > 20) {
      throw new BadRequestException('Maximum 20 pending documents per user');
    }

    const created = [];
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        throw new BadRequestException(`File ${file.originalname} exceeds 10 MB`);
      }
      if (!ALLOWED_MIMES.has(file.mimetype)) {
        throw new BadRequestException(`MIME type ${file.mimetype} not allowed`);
      }
      const sniffed = sniffMime(file.buffer);
      if (!sniffed || !ALLOWED_MIMES.has(sniffed)) {
        throw new BadRequestException(`File ${file.originalname} failed magic-byte validation`);
      }

      const storageKey = randomBytes(16).toString('hex');
      const sha256 = createHash('sha256').update(file.buffer).digest('hex');
      const originalFilenameTrunc = file.originalname.slice(0, 64);

      await writeDocument(file.buffer, storageKey);

      const doc = await this.prisma.verificationDocument.create({
        data: {
          ownerId: userId,
          kind: 'OTHER',
          originalFilenameTrunc,
          storageKey,
          byteSize: file.size,
          mimeType: file.mimetype,
          sha256,
          scanStatus: 'PENDING',
        },
      });

      // Fire ClamAV scan asynchronously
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
    // Verify all documents belong to the user
    const docs = await this.prisma.verificationDocument.findMany({
      where: { id: { in: input.documentIds }, ownerId: userId, deletedAt: null },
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

    // Link documents to record
    await this.prisma.verificationDocument.updateMany({
      where: { id: { in: input.documentIds } },
      data: { recordId: record.id },
    });

    return record;
  }
}
