import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../common/mail.service';
import { NotificationService } from '../notifications/notification.service';

type TicketStatus = 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'AWAITING_CUSTOMER' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
type TicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  OPEN: ['IN_PROGRESS', 'ESCALATED', 'CLOSED'],
  ASSIGNED: ['IN_PROGRESS', 'ESCALATED', 'CLOSED'],
  IN_PROGRESS: ['AWAITING_CUSTOMER', 'RESOLVED', 'ESCALATED', 'CLOSED'],
  AWAITING_CUSTOMER: ['IN_PROGRESS', 'RESOLVED', 'ESCALATED', 'CLOSED'],
  ESCALATED: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [],
};

@Injectable()
export class SupportService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly notifications: NotificationService,
  ) {}

  // ------------------------------------------------------------------ user API

  async createTicket(input: {
    userId: string;
    subject: string;
    message: string;
    category?: string;
  }) {
    const priority: TicketPriority =
      input.category === 'SCAM' || input.category === 'SAFETY' ? 'URGENT' : 'NORMAL';

    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId: input.userId,
        subject: input.subject,
        status: 'OPEN',
        priority,
        messages: {
          create: {
            senderId: input.userId,
            body: input.message,
            isInternal: false,
          },
        },
      },
      include: { messages: true },
    });

    // Confirmation email to user
    const user = await this.prisma.user.findUnique({
      where: { id: input.userId },
      select: { email: true, fullName: true },
    });
    if (user) {
      await this.mail.send({
        to: user.email,
        subject: `Support ticket #${ticket.id} received — KejaLens`,
        text: `Hi ${user.fullName},\n\nWe received your support ticket "${input.subject}". Our team will get back to you within 4 business hours.\n\nTicket ID: ${ticket.id}\n\n— KejaLens Support`,
      });
    }

    // Notify all SUPPORT_ADMIN users
    const supportAdmins = await this.prisma.userRoleAssignment.findMany({
      where: { role: 'SUPPORT_ADMIN' as never },
      select: { userId: true },
    });
    for (const admin of supportAdmins) {
      await this.prisma.notification.create({
        data: {
          userId: admin.userId,
          type: 'SUPPORT_TICKET_CREATED',
          payload: {
            ticketId: ticket.id,
            subject: input.subject,
            priority,
            category: input.category ?? null,
          },
        },
      });
    }

    return ticket;
  }

  async listUserTickets(userId: string) {
    return this.prisma.supportTicket.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        subject: true,
        status: true,
        priority: true,
        createdAt: true,
        updatedAt: true,
        resolvedAt: true,
      },
    });
  }

  async getTicket(userId: string, ticketId: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: { id: ticketId, userId },
      include: {
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');
    return ticket;
  }

  // --------------------------------------------------------------- admin API

  async listAllTickets() {
    return this.prisma.supportTicket.findMany({
      orderBy: [
        // URGENT first, then oldest first
        { priority: 'desc' },
        { createdAt: 'asc' },
      ],
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });
  }

  async updateTicketStatus(input: {
    ticketId: string;
    status: TicketStatus;
    assignedTo?: string;
    actorId: string;
  }) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: input.ticketId },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');

    const current = ticket.status as TicketStatus;
    const allowed = VALID_TRANSITIONS[current];
    if (!allowed.includes(input.status)) {
      throw new BadRequestException(
        `Invalid transition: ${current} → ${input.status}. Allowed: ${allowed.join(', ') || 'none'}`,
      );
    }

    const now = new Date();
    const isEscalated = input.status === 'ESCALATED';
    const isResolved = input.status === 'RESOLVED';

    const updated = await this.prisma.supportTicket.update({
      where: { id: input.ticketId },
      data: {
        status: input.status,
        ...(input.assignedTo ? { assignedTo: input.assignedTo } : {}),
        ...(isResolved ? { resolvedAt: now } : {}),
        ...(isEscalated && ticket.priority !== 'URGENT' ? { priority: 'URGENT' } : {}),
      },
    });

    // Task 14.4 — SUPPORT_TICKET_UPDATE via NotificationService
    await this.notifications.dispatch({
      userId: ticket.userId,
      event: 'SUPPORT_TICKET_UPDATE',
      subject: `Your support ticket status has changed to ${input.status}`,
      body: `Your ticket "${ticket.subject}" has been updated to ${input.status}.`,
      data: { ticketId: ticket.id, subject: ticket.subject, newStatus: input.status },
    });

    // On escalation: additionally notify all SUPER_ADMIN users (in-app only)
    if (isEscalated) {
      const superAdmins = await this.prisma.userRoleAssignment.findMany({
        where: { role: 'SUPER_ADMIN' as never },
        select: { userId: true },
      });
      for (const admin of superAdmins) {
        await this.notifications.dispatch({
          userId: admin.userId,
          event: 'SUPPORT_TICKET_UPDATE',
          subject: `Support ticket escalated: ${ticket.subject}`,
          body: `Ticket "${ticket.subject}" has been escalated and requires urgent attention.`,
          data: { ticketId: ticket.id, subject: ticket.subject, newStatus: 'ESCALATED' },
          channels: ['IN_APP'],
        });
      }
    }

    return updated;
  }

  async addInternalNote(input: {
    ticketId: string;
    actorId: string;
    note: string;
  }) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: input.ticketId },
    });
    if (!ticket) throw new NotFoundException('Ticket not found');

    return this.prisma.ticketMessage.create({
      data: {
        ticketId: input.ticketId,
        senderId: input.actorId,
        body: input.note,
        isInternal: true,
      },
    });
  }

  async getMetrics() {
    const [total, open, urgent, escalated, resolved] = await Promise.all([
      this.prisma.supportTicket.count(),
      this.prisma.supportTicket.count({ where: { status: 'OPEN' } }),
      this.prisma.supportTicket.count({ where: { priority: 'URGENT' } }),
      this.prisma.supportTicket.count({ where: { status: 'ESCALATED' } }),
      this.prisma.supportTicket.findMany({
        where: { status: 'RESOLVED', resolvedAt: { not: null } },
        select: { createdAt: true, resolvedAt: true },
      }),
    ]);

    let avgResolutionHours = 0;
    if (resolved.length > 0) {
      const totalMs = resolved.reduce((sum, t) => {
        return sum + (t.resolvedAt!.getTime() - t.createdAt.getTime());
      }, 0);
      avgResolutionHours = Math.round((totalMs / resolved.length / (1000 * 60 * 60)) * 10) / 10;
    }

    return {
      avgResolutionHours,
      openCount: open,
      urgentCount: urgent,
      escalatedCount: escalated,
      totalCount: total,
    };
  }
}
