import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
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
import { ConversationService } from './conversation.service';
import { canSeeInternalNotes } from './conversation.service';
import { MessageService } from './message.service';
import { WhatsappService } from './whatsapp.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import { RateLimitGuard } from '../common/rate-limit.guard';
import {
  createConversationSchema,
  sendMessageSchema,
  assignConversationSchema,
  listConversationsSchema,
} from './dto/conversation.dto';

type AuthRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('conversations')
@UseGuards(SessionGuard)
export class ConversationController {
  constructor(
    private readonly conversationService: ConversationService,
    private readonly messageService: MessageService,
    private readonly whatsappService: WhatsappService,
  ) {}

  @Post()
  @HttpCode(201)
  async createConversation(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parseOrThrow(createConversationSchema, body);
    return this.conversationService.createConversation({
      ...input,
      userId: req.user.userId,
    });
  }

  @Get()
  async listConversations(@Query() query: unknown, @Req() req: AuthRequest) {
    const filters = parseOrThrow(listConversationsSchema, query);
    return this.conversationService.listConversations(
      req.user.userId,
      req.user.roles,
      filters,
    );
  }

  @Get(':id')
  async getConversation(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.conversationService.getConversation(id, req.user.userId, req.user.roles);
  }

  @Post(':id/messages')
  @HttpCode(201)
  @UseGuards(RateLimitGuard)
  @RateLimit({ max: 30, window: 60 })
  async sendMessage(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthRequest,
  ) {
    const input = parseOrThrow(sendMessageSchema, body);

    // Authorization: verify requester is a participant (throws ForbiddenException for non-participants)
    const conversation = await this.conversationService.getConversation(
      id,
      req.user.userId,
      req.user.roles,
    );

    // Reject internal message types for non-privileged requesters before any service call
    const internalTypes = ['INTERNAL_NOTE', 'SYSTEM', 'AI_RESPONSE'] as const;
    if ((internalTypes as readonly string[]).includes(input.type)) {
      // The customer-safe conversation payload carries no participant rows;
      // pass whatever participant view the payload retains to the gate.
      const participants =
        (conversation as { participants?: { userId?: string | null; role: string }[] })
          .participants ?? [];
      if (!canSeeInternalNotes(req.user.userId, req.user.roles, { participants })) {
        throw new ForbiddenException('Not authorised to send this message type');
      }
    }

    const message = await this.messageService.sendMessage(
      id,
      req.user.userId,
      input.senderVisitorId ?? null,
      input.body,
      input.type,
      req.user.userId,
      req.user.roles,
    );

    // Forward to WhatsApp Cloud API for WHATSAPP channel messages (not internal notes or AI responses)
    if (
      conversation.channel === 'WHATSAPP' &&
      input.type !== 'INTERNAL_NOTE' &&
      input.type !== 'AI_RESPONSE'
    ) {
      try {
        await this.whatsappService.sendOutboundForConversation(id, input.body, req.user.userId);
      } catch (err) {
        // Re-throw BadRequestException (window expired) so the caller knows
        if ((err as { status?: number })?.status === 400) {
          throw err;
        }
        // Log but don't fail the message save for other WhatsApp API errors
        const logger = (this.whatsappService as unknown as { logger: { error: (m: string, e: unknown) => void } }).logger;
        logger.error('[conversation] WhatsApp outbound failed', err);
      }
    }

    return message;
  }

  @Get(':id/messages')
  async listMessages(
    @Param('id') id: string,
    @Req() req: AuthRequest,
    @Query('cursor') cursor?: string,
  ) {
    // Authorization: verify requester is a participant
    await this.conversationService.getConversation(id, req.user.userId, req.user.roles);
    return this.messageService.listMessages(id, cursor, undefined, req.user.userId, req.user.roles);
  }

  @Post(':id/assign')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'EMPLOYEE')
  async assignConversation(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthRequest,
  ) {
    const input = parseOrThrow(assignConversationSchema, body);
    return this.conversationService.assignConversation(id, input.assignedToId, req.user.userId);
  }

  @Post(':id/handover')
  @HttpCode(200)
  async requestHandover(@Param('id') id: string, @Req() req: AuthRequest) {
    await this.conversationService.requestHandover(id, req.user.userId);
    return { message: 'Handover requested' };
  }

  @Post(':id/close')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles('ADMIN', 'SUPER_ADMIN', 'EMPLOYEE')
  async closeConversation(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.conversationService.closeConversation(id, req.user.userId);
  }

  @Post(':id/read')
  @HttpCode(200)
  async markRead(@Param('id') id: string, @Req() req: AuthRequest) {
    await this.conversationService.markRead(id, req.user.userId);
    return { ok: true };
  }
}
