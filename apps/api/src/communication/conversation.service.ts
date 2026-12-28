import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { NotificationService } from '../notifications/notification.service';

type ConversationChannel = 'PLATFORM_CHAT' | 'WEB_CHAT' | 'WHATSAPP' | 'PROPERTY_ENQUIRY' | 'SUPPORT';
type MessageType = 'TEXT' | 'INTERNAL_NOTE' | 'AI_RESPONSE' | 'SYSTEM' | 'WHATSAPP_INBOUND' | 'WHATSAPP_OUTBOUND';

const PRIVILEGED_ROLES = ['ADMIN', 'SUPER_ADMIN', 'EMPLOYEE'] as const;

/** Returns true when the requester should see INTERNAL_NOTE messages and the
 *  full assignments/assignedTo fields.  True when:
 *  - requesterRoles includes ADMIN, SUPER_ADMIN, or EMPLOYEE, OR
 *  - the requester is a conversation participant whose participant role is EMPLOYEE.
 */
export function canSeeInternalNotes(
  requesterId: string,
  requesterRoles: string[],
  conversation: { participants: { userId?: string | null; role: string }[] },
): boolean {
  if (PRIVILEGED_ROLES.some((r) => requesterRoles.includes(r))) return true;
  return conversation.participants.some(
    (p) => p.userId === requesterId && p.role === 'EMPLOYEE',
  );
}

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

    // Customer viewers get no participant rows at all: the participant list
    // carries employee user ids and roles they have no need for. Privileged
    // viewers (admins, Super Admins, EMPLOYEE participants) keep the include.
    const viewerSafeItems = items.map((item) => {
      const record = item as typeof item & {
        participants: { userId?: string | null; role: string }[];
      };
      const privileged = canSeeInternalNotes(requesterId, requesterRoles, {
        participants: record.participants ?? [],
      });
      if (privileged) return item;
      const { participants: _participants, ...rest } = record;
      return rest;
    });

    return { items: viewerSafeItems, total, page, limit };
  }

  async getConversation(id: string, requesterId: string, requesterRoles: string[]) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        participants: true,
        messages: { where: { deletedAt: null }, orderBy: { createdAt: 'asc' } },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: { assignedTo: { select: { id: true, email: true } } },
        },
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

    const privileged = canSeeInternalNotes(requesterId, requesterRoles, conversation);

    if (privileged) {
      // Derive assignedTo from the newest active assignment (unassignedAt === null)
      const activeAssignment = conversation.assignments.find(
        (a) => (a as unknown as { unassignedAt: Date | null }).unassignedAt === null,
      );
      const assignedTo = activeAssignment
        ? (activeAssignment as unknown as { assignedTo: { id: string; email: string } }).assignedTo
        : null;
      return { ...conversation, assignedTo };
    }

    // Customer-safe payload: strip INTERNAL_NOTE messages and remove
    // assignments and the participant rows (employee user ids / roles).
    const {
      assignments: _assignments,
      participants: _participants,
      ...customerSafe
    } = conversation as typeof conversation & {
      assignments: unknown;
      participants: unknown;
    };
    return {
      ...customerSafe,
      messages: conversation.messages.filter(
        (m) => (m as unknown as { type: string }).type !== 'INTERNAL_NOTE',
      ),
    };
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

    // INTERNAL_NOTE rows are invisible to customer viewers, so they must not
    // inflate unread badges or fire NEW_MESSAGE notifications for participants
    // who can never read them.
    const customerHidden = input.type === 'INTERNAL_NOTE';

    // Increment unreadCount for all OTHER participants
    if (!customerHidden) {
      await this.prisma.conversationParticipant.updateMany({
        where: {
          conversationId,
          ...(input.senderId ? { NOT: { userId: input.senderId } } : {}),
        },
        data: { unreadCount: { increment: 1 } },
      });
    }

    // Update conversation updatedAt
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: new Date() },
    });

    // Notify all OTHER participants who have a userId (non-visitor)
    const otherParticipants = customerHidden
      ? []
      : await this.prisma.conversationParticipant.findMany({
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
    let assignment: { id: string; conversationId: string; assignedToId: string; assignedById: string };

    // Check for an existing active assignment first (inside a transaction so the
    // read and write are atomic).  When one exists, return it without creating a
    // duplicate.  If a concurrent request races past the read and the unique index
    // rejects the create with P2002, we fall back to re-reading the existing row.
    try {
      assignment = await this.prisma.$transaction(async (tx) => {
        const active = await tx.conversationAssignment.findFirst({
          where: { conversationId, unassignedAt: null },
        });
        if (active) return active as typeof assignment;
        return tx.conversationAssignment.create({
          data: { conversationId, assignedToId, assignedById },
        }) as Promise<typeof assignment>;
      });
    } catch (err: unknown) {
      // P2002 = unique constraint violation from the partial unique index
      // (concurrent retry won the race).  Re-read and return the winner.
      if ((err as { code?: string }).code === 'P2002') {
        const existing = await this.prisma.conversationAssignment.findFirst({
          where: { conversationId, unassignedAt: null },
        });
        if (!existing) throw err;
        assignment = existing as typeof assignment;
      } else {
        throw err;
      }
    }

    // Add assignee as EMPLOYEE participant if not already
    const existingParticipant = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId: assignedToId } },
    });
    if (!existingParticipant) {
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
