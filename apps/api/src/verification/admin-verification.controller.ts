import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { VerificationService } from './verification.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';

type OfficerRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('admin/verification')
@UseGuards(SessionGuard, RolesGuard)
@Roles('ADMIN', 'VERIFICATION_OFFICER')
export class AdminVerificationController {
  constructor(private readonly verification: VerificationService) {}

  /**
   * Task 9.2 — POST /api/v1/admin/verification/:id/approve
   */
  @Post(':id/approve')
  @HttpCode(200)
  async approveDocument(@Param('id') id: string, @Req() req: OfficerRequest) {
    return this.verification.approveDocument(req.user.userId, id);
  }

  /**
   * Task 9.3 — POST /api/v1/admin/verification/:id/reject
   */
  @Post(':id/reject')
  @HttpCode(200)
  async rejectDocument(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: OfficerRequest,
  ) {
    const { reason } = parseOrThrow(z.object({ reason: z.string().min(1) }), body);
    return this.verification.rejectDocument(req.user.userId, id, reason);
  }

  /**
   * Task 9.4 — POST /api/v1/admin/verification/:id/request-info
   */
  @Post(':id/request-info')
  @HttpCode(200)
  async requestInfo(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: OfficerRequest,
  ) {
    const { message } = parseOrThrow(z.object({ message: z.string().min(1) }), body);
    return this.verification.requestMoreInfo(req.user.userId, id, message);
  }
}
