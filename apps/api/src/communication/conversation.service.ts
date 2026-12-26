import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { NotificationService } from '../notifications/notification.service';

type ConversationChannel = 'PLATFORM_CHAT' | 'WEB_CHAT' | 'WHATSAPP' | 'PROPERTY_ENQUIRY' | 'SUPPORT';
type MessageType = 'TEXT' | 'INTERNAL_NOTE' | 'AI_RESPONSE' | 'SYSTEM' | 'WHATSAPP_INBOUND' | 'WHATSAPP_OUTBOUND';

@Injectable()
export class ConversationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationService,
  ) {}

  async createConversation(input: {
    channel: ConversationChannel;
    subject?: string;
    userId?: string;
    visitorId?: string;
    listingId?: string;
    enquiryId?: string;
    ticketId?: string;
  }) {
    const conversation = await this.prisma.conversation.create({
      data: {
        channel: input.channel,
        subject: input.subject,
        visitorId: input.visitorId,
        listingId: input.listingId,
        enquiryId: input.enquiryId,
        ticketId: input.ticketId,
        participants: input.userId
          ? {
              create: {
                userId: input.userId,
                role: 'CUSTOMER',
              },
            }
          : undefined,
      },
      include: { participants: true },
    });
    return conversation;
  }

  async listConversations(
    requesterId: string,
    requesterRoles: string[],
    filters: {
      status?: string;
      channel?: string;
      page?: number;
      limit?: number;
    },
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const isAdmin =
      requesterRoles.includes('ADMIN') || requesterRoles.includes('SUPER_ADMIN');

    const where: Record<string, unknown> = {};
    if (filters.status) where['status'] = filters.status;
    if (filters.channel) where['channel'] = filters.channel;
    if (!isAdmin) {
      where['participants'] = { some: { userId: requesterId } };
    }

    const [items, total] = await Promise.all([
      this.prisma.conversation.findMany({
        where: where as never,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          participants: true,
          _count: { select: { messages: true } },
        },
      }),
      this.prisma.conversation.count({ where: where as never }),
    ]);

    return { items, total, page, limit };
  }

  async getConversation(id: string, requesterId: string, requesterRoles: string[]) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: true,
        messages: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        assignments: true,
      },
    });

    if (!conversation) throw new NotFoundException('Conversation not found');

    const isAdmin =
      requesterRoles.includes('ADMIN') || requesterRoles.includes('SUPER_ADMIN');
    if (!isAdmin) {
      const isParticipant = conversation.participants.some(
        (p) => p.userId === requesterId,
      );
      if (!isParticipant) {
        throw new ForbiddenException('Not a participant in this conversation');
      }
    }

    return conversation;
  }

  async addMessage(
    conversationId: string,
    input: {
      senderId?: string | null;
      senderVisitorId?: string | null;
      body: string;
      type: MessageType;
    },
  ) {
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId: input.senderId ?? null,
        senderVisitorId: input.senderVisitorId ?? null,
        body: input.body,
        type: input.type,
      },
    });

    // Increment unreadCount for all OTHER participants
    await this.prisma.conversationParticipant.updateMany({
      where: {
        conversationId,
        ...(input.senderId ? { NOT: { userId: input.senderId } } : {}),
      },
      data: { unreadCount: { increment: 1 } },
    });

    // Update conversation updatedAt
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Notify all OTHER participants who have a userId (non-visitor)
    const otherParticipants = await this.prisma.conversationParticipant.findMany({
      where: {
        conversationId,
        userId: { not: null },
        ...(input.senderId ? { NOT: { userId: input.senderId } } : {}),
      },
      select: { userId: true },
    });

    for (const participant of otherParticipants) {
      if (participant.userId) {
        try {
          await this.notifications.dispatch({
            userId: participant.userId,
            event: 'NEW_MESSAGE',
            subject: 'New message',
            body: 'You have a new message in a conversation.',
            data: { conversationId },
          });
        } catch {
          // Notification dispatch failure must not break message delivery
        }
      }
    }

    return message;
  }

  async markRead(conversationId: string, userId: string) {
    await this.prisma.conversationParticipant.updateMany({
      where: { conversationId, userId },
      data: { unreadCount: 0 },
    });
  }

  async assignConversation(
    conversationId: string,
    assignedToId: string,
    assignedById: string,
  ) {
    const assignment = await this.prisma.conversationAssignment.create({
      data: { conversationId, assignedToId, assignedById },
    });

    // Add assignee as EMPLOYEE participant if not already
    const existing = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: assignedToId } },
    });
    if (!existing) {
      await this.prisma.conversationParticipant.create({
        data: { conversationId, userId: assignedToId, role: 'EMPLOYEE' },
      });
    }

    return assignment;
  }

  async requestHandover(conversationId: string, requesterId: string) {
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'NEEDS_HUMAN' },
    });

    // Notify all EMPLOYEE participants
    const employees = await this.prisma.conversationParticipant.findMany({
      where: { conversationId, role: 'EMPLOYEE', userId: { not: null } },
      select: { userId: true },
    });

    for (const emp of employees) {
      if (emp.userId) {
        await this.notifications.dispatch({
          userId: emp.userId,
          event: 'NEW_MESSAGE',
          subject: 'Human handover requested',
          body: `A conversation requires a human agent (ID: ${conversationId})`,
          data: { conversationId, requesterId },
        });
      }
    }
  }

  async closeConversation(conversationId: string, _actorId: string) {
    return this.prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'CLOSED', closedAt: new Date() },
    });
  }
}
