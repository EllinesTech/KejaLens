/**
 * PrivateDocsController
 *
 * Endpoints:
 *   POST   /private-docs/upload          — multipart upload
 *   POST   /private-docs/upload-url      — request presigned PUT URL
 *   POST   /private-docs/confirm         — confirm a presigned PUT upload
 *   GET    /private-docs/:id/download    — issue short-lived signed GET URL
 *   POST   /private-docs/:id/supersede   — soft-delete (replacement)
 *   DELETE /private-docs/:id             — admin hard-delete
 *
 * All endpoints require an authenticated session (SessionGuard).
 * Signed URLs are returned with Cache-Control: no-store to prevent caching.
 */

import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PrivateDocsService } from './private-docs.service';
import { SessionGuard } from '../common/session.guard';

type AuthedRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const uploadUrlSchema = z.object({
  documentKind: z.string().min(1),
  originalname: z.string().min(1).max(128),
  contentType: z.string().min(1),
});

const confirmUploadSchema = z.object({
  storageKey: z.string().min(1),
  documentKind: z.string().min(1).optional(),
  originalname: z.string().min(1).max(128).optional(),
  contentType: z.string().min(1).optional(),
  documentType: z.string().min(1).optional(),
  documentNumber: z.string().min(1).optional(),
  issuedBy: z.string().min(1).optional(),
  validUntil: z.string().min(1).optional(),
});

const MAX_FILES = 1;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

@Controller('private-docs')
@UseGuards(SessionGuard)
export class PrivateDocsController {
  constructor(private readonly privateDocs: PrivateDocsService) {}

  /**
   * POST /private-docs/upload
   * Accepts multipart/form-data with one file (PDF, JPEG, PNG, max 10 MB)
   * plus fields: documentKind, documentType?, documentNumber?, issuedBy?, validUntil?
   */
  @Post('upload')
  @HttpCode(201)
  async uploadDocument(@Req() req: AuthedRequest) {
    if (typeof (req as unknown as Record<string, unknown>).parts !== 'function') {
      throw new BadRequestException('Multipart support not available on this request.');
    }

    const fields: Record<string, string> = {};
    let uploadedFile:
      | { buffer: Buffer; mimetype: string; originalname: string; size: number }
      | undefined;

    const parts = (
      req as unknown as { parts: () => AsyncIterable<Record<string, unknown>> }
    ).parts();

    for await (const part of parts) {
      if (part.type === 'field') {
        fields[String(part.fieldname)] = String(part.value ?? '');
        continue;
      }
      if (part.type === 'file') {
        if (uploadedFile) {
          throw new BadRequestException('Only one file per request is allowed.');
        }
        const chunks: Buffer[] = [];
        let totalBytes = 0;
        const fileStream = part.file as AsyncIterable<Buffer>;
        for await (const chunk of fileStream) {
          totalBytes += chunk.length;
          if (totalBytes > MAX_FILE_BYTES) {
            throw new BadRequestException(
              `File "${String(part.filename)}" exceeds the 10 MB limit.`,
            );
          }
          chunks.push(chunk);
        }
        uploadedFile = {
          buffer: Buffer.concat(chunks),
          mimetype: String(part.mimetype ?? 'application/octet-stream'),
          originalname: String(part.filename ?? 'upload'),
          size: totalBytes,
        };
      }
    }

    if (!uploadedFile) {
      throw new BadRequestException('No file received.');
    }
    if (!fields.documentKind) {
      throw new BadRequestException('documentKind field is required.');
    }

    return this.privateDocs.uploadDocument(req.user.userId, uploadedFile, fields.documentKind, {
      documentType: fields.documentType,
      documentNumber: fields.documentNumber,
      issuedBy: fields.issuedBy,
      validUntil: fields.validUntil,
    });
  }

  /**
   * POST /private-docs/upload-url
   * Returns { storageKey, presignedUrl } for direct-to-R2 upload.
   * The caller must POST the file to presignedUrl then call /private-docs/:id/confirm.
   * Never returns a signed GET URL.
   */
  @Post('upload-url')
  @HttpCode(200)
  async requestUploadUrl(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(uploadUrlSchema, body);
    return this.privateDocs.requestUploadUrl(
      req.user.userId,
      input.documentKind,
      input.originalname,
      input.contentType,
    );
  }

  /**
   * POST /private-docs/confirm
   * Confirms a presigned PUT upload: the service verifies the object exists in
   * R2, re-validates it server-side and persists the VerificationDocument row.
   */
  @Post('confirm')
  @HttpCode(201)
  async confirmUpload(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(confirmUploadSchema, body);
    return this.privateDocs.confirmUpload(req.user.userId, input.storageKey, input);
  }

  /**
   * GET /private-docs/:id/download
   * Returns a short-lived signed URL with Cache-Control: no-store.
   */
  @Get(':id/download')
  async getDownloadUrl(
    @Param('id') id: string,
    @Req() req: AuthedRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const result = await this.privateDocs.getSignedDownloadUrl(
      req.user.userId,
      req.user.roles,
      id,
    );
    void reply.header('Cache-Control', 'no-store, no-cache, must-revalidate');
    void reply.header('Pragma', 'no-cache');
    return result;
  }

  /**
   * POST /private-docs/:id/supersede
   * Marks a document as superseded (soft-delete for replacement).
   */
  @Post(':id/supersede')
  @HttpCode(200)
  async supersede(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.privateDocs.supersede(req.user.userId, req.user.roles, id);
  }

  /**
   * DELETE /private-docs/:id
   * Admin hard-delete. Sets deletedAt in DB and removes from R2.
   */
  @Delete(':id')
  @HttpCode(200)
  async hardDelete(@Param('id') id: string, @Req() req: AuthedRequest) {
    return this.privateDocs.hardDelete(req.user.userId, req.user.roles, id);
  }
}
