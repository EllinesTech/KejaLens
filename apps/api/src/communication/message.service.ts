import { ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { canSeeInternalNotes } from './conversation.service';

type MessageType = 'TEXT' | 'INTERNAL_NOTE' | 'AI_RESPONSE' | 'SYSTEM' | 'WHATSAPP_INBOUND' | 'WHATSAPP_OUTBOUND';

const INTERNAL_TYPES: MessageType[] = ['INTERNAL_NOTE', 'AI_RESPONSE', 'SYSTEM'];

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
    requesterId?: string,
    requesterRoles?: string[],
  ) {
    // Server-side internal-type gate: only privileged senders may create internal messages
    if (INTERNAL_TYPES.includes(type)) {
      const roles = requesterRoles ?? [];
      const id = requesterId ?? '';
      // We need participant info to check participant role; fetch a lightweight view
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { participants: { select: { userId: true, role: true } } },
      });
      const participants = conversation?.participants ?? [];
      if (!canSeeInternalNotes(id, roles, { participants })) {
        throw new ForbiddenException('Not authorised to send this message type');
      }
    }

    return this.conversations.addMessage(conversationId, {
      senderId,
      senderVisitorId,
      body,
      type,
    });
  }

  async listMessages(
    conversationId: string,
    cursor?: string,
    limit = 50,
    requesterId?: string,
    requesterRoles?: string[],
  ) {
    const where: Record<string, unknown> = { conversationId, deletedAt: null };
    if (cursor) {
      where['id'] = { gt: cursor };
    }

    // Non-privileged viewers must not see INTERNAL_NOTE rows
    const roles = requesterRoles ?? [];
    const id = requesterId ?? '';
    // Fetch participants for the privilege check
    const conversation = await this.prisma.conversation.findUnique({
      where: { id: conversationId },
      select: { participants: { select: { userId: true, role: true } } },
    });
    const participants = conversation?.participants ?? [];
    const privileged = canSeeInternalNotes(id, roles, { participants });
    if (!privileged) {
      where['type'] = { not: 'INTERNAL_NOTE' };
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
