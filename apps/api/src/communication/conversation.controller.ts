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
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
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
  async sendMessage(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AuthRequest,
  ) {
    const input = parseOrThrow(sendMessageSchema, body);
    return this.messageService.sendMessage(
      id,
      req.user.userId,
      input.senderVisitorId ?? null,
      input.body,
      input.type,
    );
  }

  @Get(':id/messages')
  async listMessages(
    @Param('id') id: string,
    @Query('cursor') cursor?: string,
  ) {
    return this.messageService.listMessages(id, cursor);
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
}
