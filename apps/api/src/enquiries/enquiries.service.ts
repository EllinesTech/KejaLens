import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { EnquiryStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { MailService } from '../common/mail.service';
import { AuditService } from '../common/audit.service';

@Injectable()
export class EnquiriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly audit: AuditService,
  ) {}

  /**
   * Task 8.1 — list enquiries for the calling user.
   * sent=true  → enquiries where seekerId = userId
   * received=true / asAgent=true → enquiries where listing.advertiserId = userId
   */
  async listEnquiries(
    userId: string,
    params: { sent?: boolean; received?: boolean; asAgent?: boolean },
  ) {
    const isReceived = params.received || params.asAgent;

    if (params.sent) {
      return this.prisma.enquiry.findMany({
        where: { seekerId: userId },
        include: {
          listing: {
            select: { id: true, title: true, slug: true, advertiserId: true },
          },
          seeker: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }).then((rows) =>
        rows.map((r) => ({
          id: r.id,
          listingId: r.listingId,
          listingTitle: r.listing.title,
          listingSlug: r.listing.slug,
          seekerName: r.seeker?.fullName ?? null,
          seekerEmail: r.senderEmail,
          status: r.status,
          createdAt: r.createdAt,
          viewingDate: r.viewingDate,
        })),
      );
    }

    if (isReceived) {
      return this.prisma.enquiry.findMany({
        where: { listing: { advertiserId: userId } },
        include: {
          listing: {
            select: { id: true, title: true, slug: true, advertiserId: true },
          },
          seeker: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }).then((rows) =>
        rows.map((r) => ({
          id: r.id,
          listingId: r.listingId,
          listingTitle: r.listing.title,
          listingSlug: r.listing.slug,
          seekerName: r.seeker?.fullName ?? null,
          seekerEmail: r.senderEmail,
          status: r.status,
          createdAt: r.createdAt,
          viewingDate: r.viewingDate,
        })),
      );
    }

    // Default: return both sent and received
    const [sent, received] = await Promise.all([
      this.prisma.enquiry.findMany({
        where: { seekerId: userId },
        include: {
          listing: { select: { id: true, title: true, slug: true, advertiserId: true } },
          seeker: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.enquiry.findMany({
        where: { listing: { advertiserId: userId } },
        include: {
          listing: { select: { id: true, title: true, slug: true, advertiserId: true } },
          seeker: { select: { fullName: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const format = (r: (typeof sent)[number]) => ({
      id: r.id,
      listingId: r.listingId,
      listingTitle: r.listing.title,
      listingSlug: r.listing.slug,
      seekerName: r.seeker?.fullName ?? null,
      seekerEmail: r.senderEmail,
      status: r.status,
      createdAt: r.createdAt,
      viewingDate: r.viewingDate,
    });
    return [...sent.map(format), ...received.map(format)];
  }

  /**
   * Task 8.2 — advertiser replies to an enquiry.
   */
  async replyToEnquiry(enquiryId: string, callerId: string, message: string) {
    const enquiry = await this.prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: {
        listing: { select: { id: true, title: true, advertiserId: true } },
        seeker: { select: { id: true } },
      },
    });
    if (!enquiry) throw new NotFoundException(`Enquiry ${enquiryId} not found`);
    if (enquiry.listing.advertiserId !== callerId) {
      throw new ForbiddenException('Only the listing advertiser can reply');
    }

    const enquiryMessage = await this.prisma.enquiryMessage.create({
      data: {
        enquiryId,
        senderId: callerId,
        body: message,
      },
    });

    // Update enquiry status to REPLIED
    await this.prisma.enquiry.update({
      where: { id: enquiryId },
      data: { status: 'REPLIED' as EnquiryStatus },
    });

    // Notify the seeker (in-app)
    if (enquiry.seekerId) {
      await this.prisma.notification.create({
        data: {
          userId: enquiry.seekerId,
          type: 'ENQUIRY_REPLY',
          payload: {
            enquiryId,
            listingId: enquiry.listing.id,
            message: `You have a reply to your enquiry for ${enquiry.listing.title}`,
          },
        },
      });
    }

    await this.audit.log({
      action: 'enquiry.replied',
      entityType: 'Enquiry',
      entityId: enquiryId,
      actorUserId: callerId,
    });

    return enquiryMessage;
  }

  /**
   * Task 8.3 — either party proposes a viewing date.
   */
  async requestViewing(enquiryId: string, callerId: string, viewingDate: Date) {
    const enquiry = await this.prisma.enquiry.findUnique({
      where: { id: enquiryId },
      include: {
        listing: { select: { id: true, title: true, advertiserId: true } },
        seeker: { select: { id: true } },
      },
    });
    if (!enquiry) throw new NotFoundException(`Enquiry ${enquiryId} not found`);

    const isAdvertiser = enquiry.listing.advertiserId === callerId;
    const isSeeker = enquiry.seekerId === callerId;
    if (!isAdvertiser && !isSeeker) {
      throw new ForbiddenException('Only the advertiser or seeker can request a viewing');
    }

    const updated = await this.prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        viewingDate,
        status: 'VIEWING_ARRANGED' as EnquiryStatus,
      },
    });

    // Notify the other party
    const notifyUserId = isAdvertiser ? enquiry.seekerId : enquiry.listing.advertiserId;
    if (notifyUserId) {
      await this.prisma.notification.create({
        data: {
          userId: notifyUserId,
          type: 'VIEWING_ARRANGED',
          payload: {
            enquiryId,
            listingId: enquiry.listing.id,
            viewingDate: viewingDate.toISOString(),
            message: `A viewing has been arranged for ${enquiry.listing.title}`,
          },
        },
      });
    }

    await this.audit.log({
      action: 'enquiry.viewing_arranged',
      entityType: 'Enquiry',
      entityId: enquiryId,
      actorUserId: callerId,
    });

    return updated;
  }
}
