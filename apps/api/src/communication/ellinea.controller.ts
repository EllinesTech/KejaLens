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
  @RateLimit({ max: 10, window: 60000 })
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
    }

    const result = await this.ellinea.chat(
      conversationId,
      input.message,
      userId,
      input.visitorId,
    );

    return {
      reply: result.text,
      conversationId,
      ...(result.unavailable ? { unavailable: true } : {}),
    };
  }
}
