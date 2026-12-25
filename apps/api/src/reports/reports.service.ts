import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async createReport(input: {
    reporterId?: string;
    target: string;
    targetListingId?: string;
    targetUserId?: string;
    category: string;
    details: string;
    ipHash?: string;
  }) {
    const report = await this.prisma.fraudReport.create({
      data: {
        reporterId: input.reporterId,
        target: input.target as never,
        listingId: input.targetListingId,
        targetUserId: input.targetUserId,
        reason: input.category,
        details: input.details,
        status: 'OPEN',
      },
    });

    await this.audit.log({
      actorUserId: input.reporterId,
      action: 'fraud_report.created',
      entityType: 'FraudReport',
      entityId: report.id,
      ipHash: input.ipHash,
    });

    // Notify all admin users of the new fraud report
    const listingId = input.targetListingId;
    const admins = await this.prisma.userRoleAssignment.findMany({
      where: { role: 'ADMIN' as never },
      select: { userId: true },
    });
    for (const admin of admins) {
      await this.prisma.notification.create({
        data: {
          userId: admin.userId,
          type: 'FRAUD_REPORT_SUBMITTED',
          payload: { reportId: report.id, listingId, reason: input.category },
        },
      });
    }

    return report;
  }

  // Task 10.1: POST /api/v1/fraud-reports — authenticated endpoint with richer semantics
  async submitFraudReport(input: {
    reporterId: string;
    listingId: string;
    reason: string;
    details?: string;
  }) {
    const report = await this.prisma.fraudReport.create({
      data: {
        reporterId: input.reporterId,
        target: 'LISTING' as never,
        listingId: input.listingId,
        reason: input.reason,
        details: input.details ?? '',
        status: 'OPEN',
      },
    });

    await this.audit.log({
      actorUserId: input.reporterId,
      action: 'FRAUD_REPORT_SUBMITTED',
      entityType: 'Listing',
      entityId: input.listingId,
    });

    const admins = await this.prisma.userRoleAssignment.findMany({
      where: { role: 'ADMIN' as never },
      select: { userId: true },
    });
    for (const admin of admins) {
      await this.prisma.notification.create({
        data: {
          userId: admin.userId,
          type: 'FRAUD_REPORT_SUBMITTED',
          payload: { reportId: report.id, listingId: input.listingId, reason: input.reason },
        },
      });
    }

    return report;
  }

  async listReports(page = 1, pageSize = 20) {
    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.fraudReport.findMany({
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.fraudReport.count(),
    ]);
    return { items, total, page, pageSize };
  }

  async actionReport(id: string, adminId: string, action: 'ACTIONED' | 'DISMISSED') {
    const report = await this.prisma.fraudReport.update({
      where: { id },
      data: { status: action, assignedAdminId: adminId },
    });

    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: `fraud_report.${action.toLowerCase()}`,
      entityType: 'FraudReport',
      entityId: id,
    });

    return report;
  }
}
