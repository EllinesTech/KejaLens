import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { MessageService } from './message.service';
import { SessionGuard } from '../common/session.guard';

type AuthRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

@Controller('messages')
@UseGuards(SessionGuard)
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Get('unread-count')
  async getUnreadCount(@Req() req: AuthRequest) {
    const count = await this.messageService.getUnreadCount(req.user.userId);
    return { count };
  }
}
