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

@Controller()
export class VerificationController {
  constructor(private readonly verification: VerificationService) {}

  /**
   * POST /verification/documents
   * Accepts multipart/form-data with file uploads.
   * Note: actual multipart parsing requires @fastify/multipart plugin registration in main.ts.
   * This endpoint handles the JSON body fallback; multipart handling added in production.
   */
  @Post('verification/documents')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async uploadDocuments(@Req() _req: AuthedRequest) {
    // Multipart handling: in production use @fastify/multipart
    // For now, return 400 until multipart middleware is wired
    throw new BadRequestException('Multipart upload requires @fastify/multipart integration');
  }

  @Post('me/verification/submit')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async submitVerification(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(submitVerificationSchema, body);
    return this.verification.submitVerification(req.user.userId, input);
  }
}
