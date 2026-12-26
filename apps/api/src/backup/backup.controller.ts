import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { z } from 'zod';
import { BackupService } from './backup.service';
import { RestoreService } from './restore.service';
import { PrismaService } from '../database/prisma.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { BackupCategory, BackupTrigger } from '@prisma/client';

type AdminRequest = import('fastify').FastifyRequest & {
  user: { userId: string; roles: string[] };
};

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('admin/backup')
@UseGuards(SessionGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class BackupController {
  private readonly logger = new Logger(BackupController.name);

  constructor(
    private readonly backup: BackupService,
    private readonly restore: RestoreService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('config')
  async getConfig() {
    return this.prisma.backupConfig.findMany();
  }

  @Patch('config')
  async updateConfig(@Body() body: unknown) {
    const input = parseOrThrow(
      z.object({
        category: z.enum(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG']),
        enabled: z.boolean().optional(),
        retentionDays: z.number().int().positive().optional(),
        cronExpression: z.string().optional(),
      }),
      body,
    );
    return this.prisma.backupConfig.upsert({
      where: { category: input.category as BackupCategory },
      create: {
        category: input.category as BackupCategory,
        enabled: input.enabled ?? true,
        retentionDays: input.retentionDays ?? 30,
        cronExpression: input.cronExpression ?? '0 2 * * *',
      },
      update: {
        ...(input.enabled !== undefined && { enabled: input.enabled }),
        ...(input.retentionDays !== undefined && { retentionDays: input.retentionDays }),
        ...(input.cronExpression !== undefined && { cronExpression: input.cronExpression }),
      },
    });
  }

  @Get('runs')
  async listRuns(
    @Query('category') category?: string,
    @Query('page') page?: string,
  ) {
    const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
    const pageSize = 20;
    const where = category ? { category: category as BackupCategory } : {};
    const [items, total] = await Promise.all([
      this.prisma.backupRun.findMany({
        where,
        orderBy: { startedAt: 'desc' },
        skip: (pageNum - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.backupRun.count({ where }),
    ]);
    return { items, total, page: pageNum };
  }

  @Get('runs/:id')
  async getRun(@Param('id') id: string) {
    const run = await this.prisma.backupRun.findUnique({ where: { id } });
    if (!run) throw new NotFoundException('BackupRun not found');
    return run;
  }

  @Post('trigger')
  @HttpCode(200)
  async triggerManual(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({
        category: z.enum(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG', 'ALL']),
      }),
      body,
    );

    const userId = req.user.userId;

    if (input.category === 'ALL') {
      this.backup
        .runAllBackups(BackupTrigger.ADMIN, userId)
        .catch((err: unknown) => this.logger.error('runAllBackups error', err));
      return { message: 'Backup started' };
    }

    const handlers: Record<string, () => Promise<string>> = {
      DATABASE: () => this.backup.backupDatabase(BackupTrigger.ADMIN, userId),
      MEDIA: () => this.backup.backupMedia(BackupTrigger.ADMIN, userId),
      PRIVATE_DOCS: () => this.backup.backupPrivateDocs(BackupTrigger.ADMIN, userId),
      CONFIG: () => this.backup.backupConfig(BackupTrigger.ADMIN, userId),
    };
    const run = handlers[input.category];
    run().catch((err: unknown) => this.logger.error(`${input.category} backup error`, err));
    return { message: 'Backup triggered', category: input.category };
  }

  @Post('runs/:id/verify')
  @HttpCode(200)
  async verifyIntegrity(@Param('id') id: string) {
    const ok = await this.backup.verifyBackupIntegrity(id);
    return { runId: id, integrityOk: ok };
  }

  @Get('notifications')
  async getNotificationSettings() {
    const settings = await this.prisma.backupNotificationSettings.findFirst();
    return settings ?? { emailEnabled: false, emailAddress: '', notifyOnFailure: true, notifyOnSuccess: false };
  }

  @Patch('notifications')
  async updateNotificationSettings(@Body() body: unknown) {
    const input = parseOrThrow(
      z.object({
        emailEnabled: z.boolean().optional(),
        emailAddress: z.string().optional(),
        notifyOnFailure: z.boolean().optional(),
        notifyOnSuccess: z.boolean().optional(),
      }),
      body,
    );
    const existing = await this.prisma.backupNotificationSettings.findFirst();
    if (existing) {
      return this.prisma.backupNotificationSettings.update({
        where: { id: existing.id },
        data: input,
      });
    }
    return this.prisma.backupNotificationSettings.create({
      data: {
        emailEnabled: input.emailEnabled ?? false,
        emailAddress: input.emailAddress ?? '',
        notifyOnFailure: input.notifyOnFailure ?? true,
        notifyOnSuccess: input.notifyOnSuccess ?? false,
      },
    });
  }

  @Post('restore/token')
  @HttpCode(200)
  async generateRestoreToken(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(z.object({ runId: z.string().min(1) }), body);
    const token = await this.restore.generateConfirmationToken(req.user.userId, input.runId);
    return { token };
  }

  @Post('restore/initiate')
  @HttpCode(200)
  async initiateRestore(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({ runId: z.string().min(1), confirmationToken: z.string().min(1) }),
      body,
    );
    const report = await this.restore.initiateRestore({
      adminId: req.user.userId,
      runId: input.runId,
      confirmationToken: input.confirmationToken,
      targetEnv: 'STAGING',
    });
    return report;
  }

  @Post('restore/approve-production')
  @HttpCode(200)
  async approveProductionRestore(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({
        runId: z.string().min(1),
        secondAdminId: z.string().min(1),
        secondToken: z.string().min(1),
      }),
      body,
    );
    await this.restore.approveProductionRestore(
      req.user.userId,
      input.runId,
      input.secondAdminId,
      input.secondToken,
    );
    return { message: 'Production restore approval recorded. See docs/disaster-recovery.md for next steps.' };
  }

  @Get('runs/:id/manifest')
  async downloadManifest(@Param('id') id: string, @Res() res: FastifyReply) {
    const manifest = await this.prisma.backupManifest.findUnique({ where: { runId: id } });
    if (!manifest) throw new NotFoundException('Manifest not found for this run');
    await res
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', `attachment; filename="manifest_${id}.json"`)
      .send(manifest.manifestJson);
  }
}
