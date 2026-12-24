import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export interface AuditEventInput {
  actorUserId?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId: string;
  /** Pre-serialized JSON detail; stored in AuditEvent.meta. */
  detailJson?: string;
  /** Hashed IP (never the raw IP). */
  ipHash?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(event: AuditEventInput): Promise<void> {
    try {
      await this.prisma.auditEvent.create({
        data: {
          actorId: event.actorUserId,
          actorRole: event.actorRole,
          action: event.action,
          targetType: event.entityType,
          targetId: event.entityId,
          meta: event.detailJson,
          ipAddress: event.ipHash,
        },
      });
    } catch (err) {
      this.logger.warn('Failed to write audit event', err);
    }
  }
}
