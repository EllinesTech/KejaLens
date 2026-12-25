import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { VerificationService } from './verification.service';
import { SessionGuard } from '../common/session.guard';

type AuthedRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const submitVerificationSchema = z.object({
  level: z.enum(['IDENTITY', 'OWNERSHIP', 'AUTHORITY', 'PROFESSIONAL']),
  documentIds: z.array(z.string().min(1)).min(1).max(20),
});

/** Task 9.1 — submit body (JSON path, no file) */
const submitDocumentSchema = z.object({
  documentType: z.string().min(1),
  documentNumber: z.string().min(1),
  issuedBy: z.string().min(1),
  validUntil: z.string().optional(),
  storageKey: z.string().optional(),
});

const MAX_FILES = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

@Controller()
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  /**
   * POST /verification/documents
   * Accepts multipart/form-data with up to 5 files, 10 MB each.
   */
  @Post('verification/documents')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async uploadDocuments(@Req() req: AuthedRequest) {
    if (typeof (req as unknown as Record<string, unknown>).parts !== 'function') {
      throw new BadRequestException('Multipart support not available on this request');
    }

    const files: Array<{
      buffer: Buffer;
      mimetype: string;
      originalname: string;
      size: number;
    }> = [];

    const parts = (req as unknown as { parts: () => AsyncIterable<Record<string, unknown>> }).parts();
    for await (const part of parts) {
      if (part.type !== 'file') continue;
      if (files.length >= MAX_FILES) {
        throw new BadRequestException(`Maximum ${MAX_FILES} files per upload`);
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      const fileStream = part.file as AsyncIterable<Buffer>;
      for await (const chunk of fileStream) {
        totalBytes += chunk.length;
        if (totalBytes > MAX_FILE_BYTES) {
          throw new BadRequestException(
            `File "${String(part.filename)}" exceeds the 10 MB per-file limit`,
          );
        }
        chunks.push(chunk);
      }

      files.push({
        buffer: Buffer.concat(chunks),
        mimetype: String(part.mimetype ?? 'application/octet-stream'),
        originalname: String(part.filename ?? 'upload'),
        size: totalBytes,
      });
    }

    if (files.length === 0) {
      throw new BadRequestException('No files received');
    }

    return this.verification.uploadDocuments(req.user.userId, files);
  }

  @Post('me/verification/submit')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async submitVerification(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(submitVerificationSchema, body);
    return this.verification.submitVerification(req.user.userId, input);
  }

  /**
   * Task 9.1 — POST /api/v1/verification/submit
   * Accepts JSON body with documentType, documentNumber, issuedBy, validUntil, storageKey
   * OR multipart with those fields plus a file.
   */
  @Post('verification/submit')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async submitDocument(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(submitDocumentSchema, body);
    return this.verification.submitVerificationDocument(req.user.userId, input);
  }
}
