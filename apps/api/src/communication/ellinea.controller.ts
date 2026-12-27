import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { EllineaAiService } from './ellinea-ai.service';
import { ConversationService } from './conversation.service';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { RateLimit } from '../common/rate-limit.decorator';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const ellineaChatSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1, 'message is required'),
  visitorId: z.string().optional(),
});

const ellineaHandoffSchema = z.object({
  conversationId: z.string().min(1, 'conversationId is required'),
  visitorId: z.string().optional(),
});

function extractUserId(req: FastifyRequest): string | undefined {
  const user = (req as FastifyRequest & { user?: { userId: string } }).user;
  if (user?.userId) return user.userId;
  const authHeader = req.headers['authorization'];
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    // Soft check: attempt to decode userId from JWT payload without verifying
    // (actual verification happens in SessionGuard for protected routes)
    try {
      const token = authHeader.slice('Bearer '.length);
      const [, payloadB64] = token.split('.');
      if (payloadB64) {
        const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString());
        return typeof payload?.sub === 'string' ? payload.sub : undefined;
      }
    } catch {
      // Invalid token; treat as anonymous
    }
  }
  return undefined;
}

@Controller('ellinea')
export class EllineaController {
  constructor(
    private readonly ellinea: EllineaAiService,
    private readonly conversations: ConversationService,
  ) {}

  @Post('chat')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 10, window: 60 })
  async chat(@Body() body: unknown, @Req() req: FastifyRequest) {
    const input = parseOrThrow(ellineaChatSchema, body);
    const userId = extractUserId(req);

    let conversationId = input.conversationId;

    if (!conversationId) {
      const conversation = await this.conversations.createConversation({
        channel: 'WEB_CHAT',
        userId,
        visitorId: input.visitorId,
      });
      conversationId = conversation.id;
    } else {
      // Public endpoint: verify the caller owns this conversation before
      // writing anything into it. Mismatched ids get a 404 with no side effects.
      const allowed = await this.ellinea.assertConversationAccess(conversationId, {
        userId,
        visitorId: input.visitorId,
      });
      if (!allowed) throw new NotFoundException();
    }

    const result = await this.ellinea.chat(
      conversationId,
      input.message,
      userId,
      input.visitorId,
      req.ip,
    );

    return {
      reply: result.text,
      conversationId,
      ...(result.unavailable ? { unavailable: true } : {}),
      ...(result.handoffTriggered ? { handoffTriggered: true } : {}),
      ...(result.handoffAssigned ? { handoffAssigned: true } : {}),
    };
  }

  /**
   * Explicit human handoff endpoint — called when visitor clicks "Talk to a person".
   * Rate-limited to prevent spamming. Returns whether agents are available and
   * whether the handoff request was successfully recorded.
   */
  @Post('handoff')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 5, window: 60 })
  async handoff(@Body() body: unknown, @Req() req: FastifyRequest) {
    const input = parseOrThrow(ellineaHandoffSchema, body);
    const userId = extractUserId(req);
    const apiKey = process.env.OPENAI_API_KEY;

    // Public endpoint: only the conversation's owner may request a handoff.
    const allowed = await this.ellinea.assertConversationAccess(input.conversationId, {
      userId,
      visitorId: input.visitorId,
    });
    if (!allowed) throw new NotFoundException();

    const result = await this.ellinea.triggerHandoff(
      input.conversationId,
      { requesterId: userId ?? input.visitorId ?? 'visitor', userId, visitorId: input.visitorId },
      apiKey,
    );

    return {
      success: result.success,
      assigned: result.assigned,
      agentsAvailable: result.availability.available,
    };
  }

  /**
   * Public availability check — returns whether any ADMIN/SUPER_ADMIN user has
   * an active session. Cached in-memory for 60 s in EllineaAiService.
   */
  @Get('availability')
  @HttpCode(200)
  async availability() {
    const result = await this.ellinea.checkAgentAvailability();
    return { available: result.available, agentCount: result.agentCount };
  }
}
