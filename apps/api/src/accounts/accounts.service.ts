import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { roleAssignments: true },
    });
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      roles: [user.role, ...user.roleAssignments.map((r) => r.role)],
      emailVerifiedAt: user.emailVerifiedAt,
      phoneVerifiedAt: user.phoneVerifiedAt,
      status: user.status,
    };
  }

  async updateMe(userId: string, data: { fullName?: string; phone?: string }) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, email: true, fullName: true, phone: true },
    });
  }

  async getPreferences(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    try {
      return JSON.parse(user.preferencesJson ?? '{}');
    } catch {
      return {};
    }
  }

  async setPreferences(userId: string, prefs: unknown) {
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferencesJson: JSON.stringify(prefs) },
    });
    return prefs;
  }

  async getSavedProperties(userId: string, page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.savedProperty.findMany({
        where: { userId },
        include: { listing: true },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.savedProperty.count({ where: { userId } }),
    ]);
    return { items, total, page, pageSize };
  }

  async saveProperty(userId: string, listingId: string) {
    return this.prisma.savedProperty.upsert({
      where: { userId_listingId: { userId, listingId } },
      create: { userId, listingId },
      update: {},
    });
  }

  async unsaveProperty(userId: string, listingId: string) {
    await this.prisma.savedProperty.deleteMany({ where: { userId, listingId } });
  }

  async getSavedSearches(userId: string) {
    return this.prisma.savedSearch.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } });
  }

  async createSavedSearch(userId: string, criteriaJson: string) {
    let criteria: unknown;
    try {
      criteria = JSON.parse(criteriaJson);
    } catch {
      criteria = {};
    }
    return this.prisma.savedSearch.create({ data: { userId, criteria: criteria as never } });
  }

  async deleteSavedSearch(userId: string, id: string) {
    const existing = await this.prisma.savedSearch.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Saved search not found');
    await this.prisma.savedSearch.delete({ where: { id } });
  }

  async updateSavedSearch(userId: string, id: string, alertEnabled: boolean) {
    const existing = await this.prisma.savedSearch.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Saved search not found');
    return this.prisma.savedSearch.update({
      where: { id },
      data: { alertEnabled },
    });
  }

  async getEnquiries(userId: string) {
    return this.prisma.enquiry.findMany({
      where: { seekerId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getNotifications(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createDeleteRequest(userId: string) {
    return this.prisma.dsRequest.create({
      data: { userId, type: 'DELETION', status: 'RECEIVED' },
    });
  }

  async getSubscription(userId: string) {
    return this.prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE', expiresAt: { gt: new Date() } },
      include: { package: true },
      orderBy: { expiresAt: 'desc' },
    });
  }

  async getVerification(userId: string) {
    return this.prisma.verificationRecord.findFirst({
      where: { subjectUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getDataExport(userId: string) {
    const hasCompletedAccess = await this.prisma.dsRequest.findFirst({
      where: { userId, type: 'ACCESS', status: 'COMPLETED' },
    });
    if (!hasCompletedAccess) {
      throw new ForbiddenException('No completed ACCESS data subject request found');
    }

    const [user, listings, enquiries, savedProperties, savedSearches, verificationRecords] =
      await Promise.all([
        this.prisma.user.findUnique({ where: { id: userId } }),
        this.prisma.listing.findMany({ where: { advertiserId: userId } }),
        this.prisma.enquiry.findMany({ where: { seekerId: userId } }),
        this.prisma.savedProperty.findMany({ where: { userId } }),
        this.prisma.savedSearch.findMany({ where: { userId } }),
        this.prisma.verificationRecord.findMany({ where: { subjectUserId: userId } }),
      ]);

    return { user, listings, enquiries, savedProperties, savedSearches, verificationRecords };
  }

  async getOwnListings(userId: string) {
    return this.prisma.listing.findMany({
      where: { advertiserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getOwnListingById(userId: string, id: string) {
    const listing = await this.prisma.listing.findFirst({ where: { id, advertiserId: userId } });
    if (!listing) throw new NotFoundException('Listing not found');
    return listing;
  }

  async updateListingAvailability(userId: string, id: string, availability: string) {
    const listing = await this.prisma.listing.findFirst({ where: { id, advertiserId: userId } });
    if (!listing) throw new NotFoundException('Listing not found');
    return this.prisma.listing.update({
      where: { id },
      data: { availability: availability as never, availabilityConfirmedAt: new Date() },
    });
  }

  async getListingEnquiries(userId: string, listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, advertiserId: userId },
    });
    if (!listing) throw new NotFoundException('Listing not found');
    return this.prisma.enquiry.findMany({ where: { listingId }, orderBy: { createdAt: 'desc' } });
  }

  async getListingAnalytics(userId: string, listingId: string) {
    const listing = await this.prisma.listing.findFirst({
      where: { id: listingId, advertiserId: userId },
    });
    if (!listing) throw new NotFoundException('Listing not found');
    return this.prisma.listingStat.findUnique({ where: { listingId } });
  }

  // Task 10.5: POST /account/appeal — submit a suspension appeal
  async submitAppeal(userId: string, message: string) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId,
        subject: 'Account suspension appeal',
        status: 'OPEN',
        priority: 'HIGH',
        messages: {
          create: {
            senderId: userId,
            body: message,
          },
        },
      },
      include: { messages: true },
    });

    await this.audit.log({
      actorUserId: userId,
      action: 'SUSPENSION_APPEAL_SUBMITTED',
      entityType: 'SupportTicket',
      entityId: ticket.id,
    });

    const admins = await this.prisma.userRoleAssignment.findMany({
      where: { role: 'ADMIN' as never },
      select: { userId: true },
    });
    for (const admin of admins) {
      await this.prisma.notification.create({
        data: {
          userId: admin.userId,
          type: 'SUSPENSION_APPEAL_SUBMITTED',
          payload: { ticketId: ticket.id, appealerId: userId },
        },
      });
    }

    return ticket;
  }
}
