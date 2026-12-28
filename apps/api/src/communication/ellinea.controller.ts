import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { EllineaAiService } from './ellinea-ai.service';
import { ConversationService } from './conversation.service';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import { OptionalSessionGuard } from '../common/session.guard';
import { issueVisitorToken, verifyVisitorToken, KL_VISITOR_COOKIE } from './visitor-token';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

// visitorId removed — ownership is carried exclusively by the kl_visitor cookie
// issued by this server. Body-supplied visitor ids are structurally ignored.
const ellineaChatSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1, 'message is required'),
});

const ellineaHandoffSchema = z.object({
  conversationId: z.string().min(1, 'conversationId is required'),
});

/**
 * Participant identity comes exclusively from OptionalSessionGuard, which
 * verifies the bearer token (signature, expiry, live session, token binding)
 * before exposing req.user. Unverified JWT payloads are never decoded here,
 * so a forged or expired token cannot impersonate a participant; requests
 * without a bearer token keep their anonymous visitor identity.
 */
function extractUserId(req: FastifyRequest): string | undefined {
  return (req as FastifyRequest & { user?: { userId: string } }).user?.userId;
}

/**
 * Read and verify the kl_visitor cookie. Returns the visitorId if the cookie
 * is present and its HMAC-SHA256 MAC is valid; otherwise returns undefined.
 */
function extractCookieVisitorId(req: FastifyRequest): string | undefined {
  const cookies = (req as FastifyRequest & { cookies?: Record<string, string | undefined> })
    .cookies;
  const raw = cookies?.[KL_VISITOR_COOKIE];
  if (!raw) return undefined;
  return verifyVisitorToken(raw) ?? undefined;
}

function visitorCookieOptions() {
  return {
    httpOnly: true as const,
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    // 90 days in seconds — matches the HMAC TTL inside the token payload so the
    // browser does not evict the cookie before the token's own expiry window.
    maxAge: 90 * 24 * 60 * 60,
  };
}

@Controller('ellinea')
export class EllineaController {
  constructor(
    private readonly ellinea: EllineaAiService,
    private readonly conversations: ConversationService,
  ) {}

  @Post('chat')
  @HttpCode(200)
  @UseGuards(OptionalSessionGuard, RateLimitGuard)
  @RateLimit({ max: 10, window: 60 })
  async chat(
    @Body() body: unknown,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    const input = parseOrThrow(ellineaChatSchema, body);
    const userId = extractUserId(req);

    // Visitor identity comes from the server-issued kl_visitor cookie only.
    // Body-supplied visitorId values are ignored so a leaked id cannot be used
    // as a credential.
    let cookieVisitorId = extractCookieVisitorId(req);
    let conversationId = input.conversationId;

    if (!conversationId) {
      // No existing conversation — issue or reuse a visitor token and start
      // a new conversation.
      if (!cookieVisitorId) {
        const token = issueVisitorToken();
        cookieVisitorId = token.visitorId;
        reply.setCookie(KL_VISITOR_COOKIE, token.cookieValue, visitorCookieOptions());
      }
      const conversation = await this.conversations.createConversation({
        channel: 'WEB_CHAT',
        userId,
        visitorId: cookieVisitorId,
      });
      conversationId = conversation.id;
    } else {
      // Continuing an existing conversation — verify ownership using the
      // cookie-derived visitorId (or verified bearer userId for participants).
      const allowed = await this.ellinea.assertConversationAccess(conversationId, {
        userId,
        visitorId: cookieVisitorId,
      });
      if (!allowed) throw new NotFoundException();
    }

    const result = await this.ellinea.chat(
      conversationId,
      input.message,
      userId,
      cookieVisitorId,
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
  @UseGuards(OptionalSessionGuard, RateLimitGuard)
  @RateLimit({ max: 5, window: 60 })
  async handoff(
    @Body() body: unknown,
    @Req() req: FastifyRequest,
  ) {
    const input = parseOrThrow(ellineaHandoffSchema, body);
    const userId = extractUserId(req);
    const apiKey = process.env.OPENAI_API_KEY;

    // Visitor identity from the server-issued cookie only.
    const cookieVisitorId = extractCookieVisitorId(req);

    // Public endpoint: only the conversation's owner may request a handoff.
    const allowed = await this.ellinea.assertConversationAccess(input.conversationId, {
      userId,
      visitorId: cookieVisitorId,
    });
    if (!allowed) throw new NotFoundException();

    const result = await this.ellinea.triggerHandoff(
      input.conversationId,
      {
        requesterId: userId ?? cookieVisitorId ?? 'visitor',
        userId,
        visitorId: cookieVisitorId,
      },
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
   * Rate-limited to prevent scraping the admin-session signal.
   */
  @Get('availability')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 30, window: 60 })
  async availability() {
    const result = await this.ellinea.checkAgentAvailability();
    return { available: result.available };
  }
}
