import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import { MailService } from '../common/mail.service';
import { SearchService } from '../search/search.service';
import { readDocument, DocumentNotFoundError } from '../storage/document-store';

function readPreferences(raw: string | null | undefined): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly search: SearchService,
  ) {}

  // --- Users ---
  async listUsers(page = 1, pageSize = 20, status?: string) {
    const skip = (page - 1) * pageSize;
    const where = status ? { status: status as never } : {};
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.user.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async suspendUser(adminId: string, userId: string, reason?: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { status: 'SUSPENDED' } });
    await this.prisma.session.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    // Suspend all PUBLISHED and SUBMITTED listings for this user
    const affectedListings = await this.prisma.listing.findMany({
      where: { advertiserId: userId, status: { in: ['PUBLISHED', 'SUBMITTED'] } },
      select: { id: true },
    });
    if (affectedListings.length > 0) {
      const affectedIds = affectedListings.map((l) => l.id);
      await this.prisma.listing.updateMany({
        where: { id: { in: affectedIds } },
        data: { status: 'SUSPENDED' },
      });
      await this.search.deleteListingDocuments(affectedIds);
    }

    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'ACCOUNT_SUSPENDED',
      entityType: 'User',
      entityId: userId,
      detailJson: JSON.stringify({ reason }),
    });

    // In-app notification to the suspended user
    await this.prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_SUSPENDED',
        payload: { reason: reason ?? 'Policy violation' },
      },
    });
  }

  async reinstateUser(adminId: string, userId: string) {
    await this.prisma.user.update({ where: { id: userId }, data: { status: 'ACTIVE' } });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'user.reinstate',
      entityType: 'User',
      entityId: userId,
    });
  }

  async updateUserRoles(
    adminId: string,
    userId: string,
    add: string[],
    remove: string[],
    callerRoles: string[] = [],
  ) {
    if (add.includes('ADMIN')) throw new ForbiddenException('Cannot add ADMIN role');

    // Task 11.6: Finance Admin ↔ Security Admin mutual exclusion for non-SUPER_ADMIN callers.
    const isSuperAdmin = callerRoles.includes('SUPER_ADMIN');
    if (!isSuperAdmin && add.length > 0) {
      const existing = await this.prisma.userRoleAssignment.findMany({
        where: { userId },
        select: { role: true },
      });
      const currentRoles = new Set([
        ...existing.map((r) => String(r.role)),
        ...add,
      ]);
      // Remove any that are being explicitly removed in the same call.
      for (const r of remove) currentRoles.delete(r);

      if (currentRoles.has('FINANCE_ADMIN') && currentRoles.has('SECURITY_ADMIN')) {
        throw new ForbiddenException(
          'A user cannot hold both Finance Administrator and Security Administrator roles',
        );
      }
    }

    if (add.length) {
      await this.prisma.userRoleAssignment.createMany({
        data: add.map((role) => ({ userId, role: role as never })),
        skipDuplicates: true,
      });
    }
    if (remove.length) {
      await this.prisma.userRoleAssignment.deleteMany({
        where: { userId, role: { in: remove as never[] } },
      });
    }
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'user.roles_updated',
      entityType: 'User',
      entityId: userId,
      detailJson: JSON.stringify({ add, remove }),
    });
  }

  /** Forces the user to enrol TOTP MFA at their next sign-in. */
  async enforceUserMfa(adminId: string, userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    const preferences = readPreferences(user.preferencesJson);
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferencesJson: JSON.stringify({ ...preferences, mfaEnforced: true }) },
    });
    await this.mail.sendMfaEnforcedEmail(user.email);
    await this.audit.log({ actorUserId: adminId, actorRole: 'ADMIN', action: 'auth.mfa_enforced', entityType: 'User', entityId: userId });
  }

  // --- Verifications ---
  async listVerifications(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.verificationRecord.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.verificationRecord.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async approveVerification(adminId: string, id: string) {
    const record = await this.prisma.verificationRecord.findUniqueOrThrow({ where: { id } });
    const statusMap: Record<string, string> = {
      IDENTITY_VERIFIED: 'OWNERSHIP_VERIFIED',
      OWNERSHIP_PENDING: 'OWNERSHIP_VERIFIED',
      OWNERSHIP_VERIFIED: 'AUTHORITY_VERIFIED',
      AUTHORITY_VERIFIED: 'PROFESSIONAL_VERIFIED',
    };
    const nextStatus = statusMap[record.status] ?? 'PROFESSIONAL_VERIFIED';
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);
    await this.prisma.verificationRecord.update({
      where: { id },
      data: { status: nextStatus as never, decidedBy: adminId, decidedAt: new Date(), expiresAt },
    });
    await this.prisma.verificationEvent.create({
      data: {
        recordId: id,
        actorId: adminId,
        fromStatus: record.status as never,
        toStatus: nextStatus as never,
      },
    });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'verification.approve',
      entityType: 'VerificationRecord',
      entityId: id,
    });
  }

  async rejectVerification(adminId: string, id: string, reason: string) {
    const record = await this.prisma.verificationRecord.findUniqueOrThrow({ where: { id } });
    await this.prisma.verificationRecord.update({
      where: { id },
      data: { status: 'REJECTED', decidedBy: adminId, decidedAt: new Date(), reason },
    });
    await this.prisma.verificationEvent.create({
      data: {
        recordId: id,
        actorId: adminId,
        fromStatus: record.status as never,
        toStatus: 'REJECTED',
      },
    });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'verification.reject',
      entityType: 'VerificationRecord',
      entityId: id,
    });
  }

  async revokeVerification(adminId: string, id: string) {
    const record = await this.prisma.verificationRecord.findUniqueOrThrow({ where: { id } });
    await this.prisma.verificationRecord.update({ where: { id }, data: { status: 'SUSPENDED' } });
    await this.prisma.verificationEvent.create({
      data: {
        recordId: id,
        actorId: adminId,
        fromStatus: record.status as never,
        toStatus: 'SUSPENDED',
      },
    });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'verification.revoke',
      entityType: 'VerificationRecord',
      entityId: id,
    });
  }

  async getDocumentBytes(
    adminId: string,
    id: string,
    ipHash?: string,
  ): Promise<{ buf: Buffer; mimeType: string }> {
    const doc = await this.prisma.verificationDocument.findUniqueOrThrow({ where: { id } });
    if (doc.scanStatus !== 'CLEAN') throw new ForbiddenException('Document not safe to serve');
    let buf: Buffer;
    try {
      buf = await readDocument(doc.storageKey);
    } catch (err) {
      if (err instanceof DocumentNotFoundError) {
        throw new NotFoundException('Document object not found in storage.');
      }
      throw err;
    }
    await this.prisma.documentAccessLog.create({
      data: { documentId: id, actorId: adminId, action: 'VIEW', ipHash },
    });
    return { buf, mimeType: doc.mimeType };
  }

  // --- Listings ---
  async listListings(page = 1, pageSize = 20, status?: string) {
    const skip = (page - 1) * pageSize;
    const where = status ? { status: status as never } : {};
    const [items, total] = await Promise.all([
      this.prisma.listing.findMany({ where, skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.listing.count({ where }),
    ]);
    return { items, total, page, pageSize };
  }

  async publishListing(adminId: string, id: string) {
    await this.prisma.$transaction(async (tx) => {
      const listing = await tx.listing.findUniqueOrThrow({ where: { id } });
      const sub = await tx.subscription.findFirst({
        where: {
          OR: [
            { userId: listing.advertiserId },
            ...(listing.orgId ? [{ orgId: listing.orgId }] : []),
          ],
          status: 'ACTIVE',
          expiresAt: { gt: new Date() },
        },
        include: { package: true },
      });
      const quota = sub?.package.listingQuota ?? 1;
      const count = await tx.listing.count({
        where: {
          advertiserId: listing.advertiserId,
          status: { in: ['PUBLISHED', 'PENDING_REVIEW'] },
          id: { not: id },
        },
      });
      if (count >= quota) throw new ForbiddenException('QUOTA_EXCEEDED');

      const durationDays = sub?.package.listingDurationDays ?? 60;
      const expiredAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000);
      const featured = sub?.package.featuredListings ? sub.package.featuredListings > 0 : false;

      await tx.listing.update({
        where: { id },
        data: { status: 'PUBLISHED', publishedAt: new Date(), expiredAt, featured },
      });
    });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'listing.publish',
      entityType: 'Listing',
      entityId: id,
    });
  }

  async rejectListing(adminId: string, id: string, reason: string) {
    await this.prisma.listing.update({ where: { id }, data: { status: 'REJECTED' } });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'listing.reject',
      entityType: 'Listing',
      entityId: id,
      detailJson: JSON.stringify({ reason }),
    });
  }

  async suspendListing(adminId: string, id: string) {
    await this.prisma.listing.update({ where: { id }, data: { status: 'PAUSED' } });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'listing.suspend',
      entityType: 'Listing',
      entityId: id,
    });
  }

  async reinstateListing(adminId: string, id: string) {
    await this.prisma.listing.update({ where: { id }, data: { status: 'PUBLISHED' } });
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'listing.reinstate',
      entityType: 'Listing',
      entityId: id,
    });
  }

  // --- DSR ---
  async listDsr(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.dsRequest.findMany({ skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.dsRequest.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async completeDsr(adminId: string, id: string) {
    const req = await this.prisma.dsRequest.findUniqueOrThrow({ where: { id } });
    await this.prisma.dsRequest.update({
      where: { id },
      data: { status: 'COMPLETED', decidedAt: new Date() },
    });
    if (req.type === 'DELETION') {
      await this.prisma.user.update({
        where: { id: req.userId },
        data: {
          email: `deleted-${req.userId}@kejalens.invalid`,
          fullName: '[DELETED]',
          phone: null,
          passwordHash: '[DELETED]',
          deletedAt: new Date(),
          anonymizedAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        },
      });
    }
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'dsr.complete',
      entityType: 'DsRequest',
      entityId: id,
    });
  }

  // --- Audit / Flags ---
  async listAuditEvents(page = 1, pageSize = 50) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.auditEvent.findMany({ skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.auditEvent.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async listFlags(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.listingFlag.findMany({ skip, take: pageSize, orderBy: { createdAt: 'desc' } }),
      this.prisma.listingFlag.count(),
    ]);
    return { items, total, page, pageSize };
  }

  // --- Phone deny rules ---
  async listPhoneDenyRules() {
    return this.prisma.phoneDenyRule.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createPhoneDenyRule(data: { pattern: string; reason: string }, adminId: string) {
    return this.prisma.phoneDenyRule.create({ data: { ...data, updatedBy: adminId } });
  }

  async updatePhoneDenyRule(
    id: string,
    data: { active?: boolean; reason?: string },
    adminId: string,
  ) {
    return this.prisma.phoneDenyRule.update({
      where: { id },
      data: { ...data, updatedBy: adminId },
    });
  }

  // --- Employee management ---
  async inviteEmployee(actorId: string, input: { email: string; fullName: string }) {
    const { createHash, randomBytes } = await import('crypto');

    // Create user account with ADMIN role and PENDING status
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        passwordHash: '',
        role: 'ADMIN',
        status: 'PENDING',
      },
    });

    // Create OTP invite token
    const rawToken = randomBytes(32).toString('hex');
    const codeHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose: 'EMPLOYEE_INVITE',
        kind: 'TOKEN',
        codeHash,
        expiresAt,
      },
    });

    const webOrigin = process.env.WEB_ORIGIN;
    if (!webOrigin) {
      throw new Error('WEB_ORIGIN environment variable is not configured');
    }

    await this.mail.send({
      to: input.email,
      subject: 'You have been invited to join KejaLens',
      text: `Hi ${input.fullName},\n\nYou have been invited to join the KejaLens team.\n\nAccept your invitation and set your password using this link:\n${webOrigin}/accept-invite?token=${rawToken}\n\nThis link expires in 7 days.\n\n— KejaLens`,
    });

    await this.audit.log({
      actorUserId: actorId,
      actorRole: 'ADMIN',
      action: 'employee.invite',
      entityType: 'User',
      entityId: user.id,
      detailJson: JSON.stringify({ email: input.email }),
    });

    return { userId: user.id, email: user.email };
  }

  async listEmployees() {
    return this.prisma.user.findMany({
      where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
