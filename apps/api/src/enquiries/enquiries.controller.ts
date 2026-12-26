import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { EnquiriesService } from './enquiries.service';
import { replyBodySchema, requestViewingBodySchema } from './enquiries.dto';
import { SessionGuard } from '../common/session.guard';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('enquiries')
@UseGuards(SessionGuard)
export class EnquiriesController {
  constructor(private readonly enquiries: EnquiriesService) {}

  /**
   * Task 8.1 — GET /api/v1/enquiries
   * ?sent=true      → enquiries where seekerId = req.user.id
   * ?received=true  → enquiries where listing.advertiserId = req.user.id
   * ?asAgent=true   → alias for received
   */
  @Get()
  async list(
    @Query() query: Record<string, string | undefined>,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.enquiries.listEnquiries(req.user!.userId, {
      sent: query['sent'] === 'true',
      received: query['received'] === 'true',
      asAgent: query['asAgent'] === 'true',
    });
  }

  /**
   * Task 8.2 — POST /api/v1/enquiries/:id/reply
   * Advertiser replies to an enquiry.
   */
  @Post(':id/reply')
  @HttpCode(201)
  async reply(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(replyBodySchema, body);
    return this.enquiries.replyToEnquiry(id, req.user!.userId, parsed.message);
  }

  /**
   * Task 8.3 — POST /api/v1/enquiries/:id/request-viewing
   * Either party proposes a viewing date.
   */
  @Post(':id/request-viewing')
  @HttpCode(200)
  async requestViewing(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    const parsed = parseOrThrow(requestViewingBodySchema, body);
    return this.enquiries.requestViewing(id, req.user!.userId, new Date(parsed.viewingDate));
  }

  /**
   * FEAT-002 step 2 — GET /api/v1/enquiries/:id/conversation
   * Returns (or creates) the conversation linked to the enquiry.
   */
  @Get(':id/conversation')
  async getConversation(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: { userId: string; roles: string[] } },
  ) {
    return this.enquiries.getEnquiryConversation(id, req.user!.userId);
  }
}
