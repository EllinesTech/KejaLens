import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import { SearchService } from '../search/search.service';
import { R2Service, FALLBACK_COVER_IMAGE } from '../storage/r2.service';

@Injectable()
export class AccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly search: SearchService,
    private readonly r2: R2Service,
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
        include: {
          listing: {
            include: {
              images: {
                // Saved-property covers only surface ClamAV-CLEAN media;
                // unscanned rows fall back to the placeholder cover.
                where: { scanStatus: 'CLEAN' as never },
                take: 1,
                orderBy: { sortOrder: 'asc' },
                select: { urlOrPath: true, storageKey: true },
              },
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.savedProperty.count({ where: { userId } }),
    ]);

    // Resolve the cover URL for each saved listing.
    const resolvedItems = items.map((item) => {
      const cover = item.listing.images[0] ?? null;
      const rawRef = cover?.urlOrPath ?? cover?.storageKey ?? null;
      const coverUrl = rawRef
        ? this.r2.resolvePublicImageUrl(rawRef, FALLBACK_COVER_IMAGE)
        : FALLBACK_COVER_IMAGE;
      return { ...item, listing: { ...item.listing, coverUrl } };
    });

    return { items: resolvedItems, total, page, pageSize };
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

  async updateSavedSearch(userId: string, id: string, alertEnabled?: boolean, name?: string) {
    const existing = await this.prisma.savedSearch.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Saved search not found');
    return this.prisma.savedSearch.update({
      where: { id },
      data: {
        ...(alertEnabled !== undefined ? { alertEnabled } : {}),
        ...(name !== undefined ? { name } : {}),
      },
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
    const [user, listings, enquiries, savedProperties, savedSearches, payments] =
      await Promise.all([
        this.prisma.user.findUnique({ where: { id: userId } }),
        this.prisma.listing.findMany({
          where: { advertiserId: userId },
          include: { images: { select: { storageKey: true, mimeType: true, sizeBytes: true } } },
        }),
        this.prisma.enquiry.findMany({ where: { seekerId: userId } }),
        this.prisma.savedProperty.findMany({ where: { userId } }),
        this.prisma.savedSearch.findMany({ where: { userId } }),
        this.prisma.payment.findMany({
          where: { subscription: { userId } },
          include: { subscription: { select: { packageId: true, status: true } } },
        }),
      ]);

    return { user, listings, enquiries, savedProperties, savedSearches, payments };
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

  // Task 18.6: DELETE /account — pseudonymise and purge user data
  async deleteAccount(userId: string): Promise<void> {
    // 1. Pseudonymise user record.
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        email: `deleted_${userId}@deleted.kejalens`,
        fullName: 'Deleted User',
        phone: null,
        status: 'DELETED' as never,
      },
    });

    // 2. Revoke all active sessions.
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    // 3. Archive published/submitted listings and remove from search index.
    const listingsToArchive = await this.prisma.listing.findMany({
      where: {
        advertiserId: userId,
        status: { in: ['PUBLISHED', 'SUBMITTED'] as never[] },
      },
      include: { images: true },
    });

    for (const listing of listingsToArchive) {
      await this.prisma.listing.update({
        where: { id: listing.id },
        data: { status: 'ARCHIVED' as never },
      });
      try {
        await this.search.deleteListingDocument(listing.id);
      } catch {
        // Best-effort: search removal should not block account deletion.
      }

      // 4. Delete all ListingMedia (images) from R2.
      for (const image of listing.images) {
        try {
          await this.r2.deleteFile(image.storageKey);
        } catch {
          // Best-effort: R2 deletion should not block account deletion.
        }
      }
      // Invalidate the Drive backup bookkeeping for the removed objects so the
      // MEDIA backup/restore never resurrects deleted account media.
      try {
        await this.prisma.backupFileRecord.deleteMany({
          where: { storageKey: { in: listing.images.map((image) => image.storageKey) } },
        });
      } catch {
        // Best-effort: backup-record invalidation must not block deletion.
      }
    }

    // 5. Audit the deletion.
    await this.audit.log({
      actorUserId: userId,
      action: 'ACCOUNT_DELETED',
      entityType: 'User',
      entityId: userId,
    });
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

  async updateTermsConsent(userId: string, termsVersion: string, termsAcceptedAt: Date) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { termsVersion, termsAcceptedAt },
      select: { id: true, termsVersion: true, termsAcceptedAt: true },
    });
  }
}
