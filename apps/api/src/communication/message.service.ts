import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';

type MessageType = 'TEXT' | 'INTERNAL_NOTE' | 'AI_RESPONSE' | 'SYSTEM' | 'WHATSAPP_INBOUND' | 'WHATSAPP_OUTBOUND';

@Injectable()
export class MessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationService,
  ) {}

  async sendMessage(
    conversationId: string,
    senderId: string | null,
    senderVisitorId: string | null,
    body: string,
    type: MessageType,
  ) {
    return this.conversations.addMessage(conversationId, {
      senderId,
      senderVisitorId,
      body,
      type,
    });
  }

  async listMessages(conversationId: string, cursor?: string, limit = 50) {
    const where: Record<string, unknown> = { conversationId, deletedAt: null };
    if (cursor) {
      where['id'] = { gt: cursor };
    }

    return this.prisma.message.findMany({
      where: where as never,
      orderBy: { createdAt: 'asc' },
      take: limit,
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    const result = await this.prisma.conversationParticipant.findMany({
      where: { userId },
      select: { unreadCount: true },
    });
    return result.reduce((sum, p) => sum + p.unreadCount, 0);
  }
}
