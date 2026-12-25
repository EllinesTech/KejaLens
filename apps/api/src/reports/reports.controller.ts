import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { createHash } from 'crypto';
import { z } from 'zod';
import { ReportsService } from './reports.service';
import { SessionGuard } from '../common/session.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';

type MaybeAuthedRequest = FastifyRequest & { user?: { userId: string; roles: string[] } };
type AuthedRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const createReportSchema = z.object({
  target: z.enum(['LISTING', 'ADVERTISER', 'AGENT']),
  targetListingId: z.string().optional(),
  targetUserId: z.string().optional(),
  category: z.string().min(1).max(100),
  details: z.string().min(10).max(4000),
});

// Task 10.1: authenticated fraud report schema
const fraudReportSchema = z.object({
  listingId: z.string().min(1),
  reason: z.string().min(1).max(200),
  details: z.string().max(4000).optional(),
});

const actionReportSchema = z.object({
  action: z.enum(['ACTIONED', 'DISMISSED']),
});

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Post('reports')
  @HttpCode(201)
  @RateLimit({ window: 3600, max: 3, keyFn: (req) => `${req.ip}:report` })
  async createReport(@Body() body: unknown, @Req() req: MaybeAuthedRequest) {
    const input = parseOrThrow(createReportSchema, body);
    const ipHash = createHash('sha256')
      .update(req.ip ?? '')
      .digest('hex');
    return this.reports.createReport({
      ...input,
      reporterId: req.user?.userId,
      ipHash,
    });
  }

  // Task 10.1: POST /fraud-reports — requires authentication
  @Post('fraud-reports')
  @HttpCode(201)
  @UseGuards(SessionGuard)
  async submitFraudReport(@Body() body: unknown, @Req() req: AuthedRequest) {
    const input = parseOrThrow(fraudReportSchema, body);
    return this.reports.submitFraudReport({
      reporterId: req.user.userId,
      ...input,
    });
  }

  @Get('admin/reports')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN')
  async listReports(@Query('page') page?: string, @Query('pageSize') pageSize?: string) {
    return this.reports.listReports(
      page ? parseInt(page, 10) : 1,
      pageSize ? parseInt(pageSize, 10) : 20,
    );
  }

  @Post('admin/reports/:id/action')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(200)
  async actionReport(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user: { userId: string } },
  ) {
    const input = parseOrThrow(actionReportSchema, body);
    return this.reports.actionReport(id, req.user.userId, input.action);
  }
}
