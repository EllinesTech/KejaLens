import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { PaymentsService, assertSinglePrimary } from './payments.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';

type AdminRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const providerKeySchema = z.enum(['PAYSTACK', 'PAYPAL', 'POCHI', 'EQUITY']);

const settingsUpdateSchema = z.object({
  primaryProvider: z.union([z.string(), z.array(z.string())]).optional(),
  testMode: z.boolean().optional(),
  pochiInstructions: z.string().optional(),
  equityPaybill: z.string().nullable().optional(),
  providers: z
    .array(
      z.object({
        provider: z.string().min(1),
        enabled: z.boolean(),
        mode: z.enum(['TEST', 'LIVE']).optional(),
      }),
    )
    .optional(),
});

const credentialsSchema = z.object({
  secretKey: z.string().optional(),
  liveSecretKey: z.string().optional(),
  webhookSecret: z.string().optional(),
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  webhookId: z.string().optional(),
});

const packageUpdateSchema = z.object({
  priceKes: z.number().nonnegative().optional(),
  currency: z.string().min(3).max(8).optional(),
  listingDurationDays: z.number().int().positive().optional(),
  active: z.boolean().optional(),
});

/**
 * Super Admin → Settings → Payments & Billing endpoints.
 *
 * Every handler is guarded by SessionGuard + RolesGuard with the SUPER_ADMIN
 * role. Provider credentials are write-only: the upsert response and every
 * settings/transaction response carry booleans and metadata only —
 * credentialsEncrypted values are never serialized.
 */
@Controller('admin/payments')
@UseGuards(SessionGuard, RolesGuard)
@Roles('SUPER_ADMIN')
export class PaymentsAdminController {
  constructor(private readonly payments: PaymentsService) {}

  @Get('settings')
  async getSettings() {
    return this.payments.adminGetSettings();
  }

  @Put('settings')
  async updateSettings(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(settingsUpdateSchema, body);
    // Reject zero or multiple primaries before the service touches any row.
    assertSinglePrimary(
      input.primaryProvider === undefined
        ? []
        : Array.isArray(input.primaryProvider)
          ? input.primaryProvider
          : [input.primaryProvider],
    );
    return this.payments.adminUpdateSettings(req.user.userId, input);
  }

  @Put('credentials/:provider')
  async upsertCredentials(
    @Param('provider') provider: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const providerKey = parseOrThrow(providerKeySchema, provider);
    const input = parseOrThrow(credentialsSchema, body);
    return this.payments.adminUpsertCredentials(req.user.userId, providerKey, input);
  }

  @Get('transactions')
  async listTransactions(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('provider') provider?: string,
    @Query('status') status?: string,
    @Query('userId') userId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.payments.adminListTransactions({
      from,
      to,
      provider,
      status,
      userId,
      page: page ? Math.max(1, parseInt(page, 10)) : 1,
      limit: limit ? Math.min(100, Math.max(1, parseInt(limit, 10))) : 20,
    });
  }

  @Get('failures')
  async listFailures() {
    return this.payments.adminListFailures();
  }

  @Get('reports/summary')
  async reportsSummary() {
    return this.payments.adminReportsSummary();
  }

  @Post(':id/approve')
  @HttpCode(200)
  async approvePayment(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(z.object({ note: z.string().optional() }), body ?? {});
    return this.payments.adminApproveManualPayment(req.user.userId, id, input?.note);
  }

  @Post(':id/reject')
  @HttpCode(200)
  async rejectPayment(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(z.object({ reason: z.string().min(1) }), body);
    return this.payments.adminRejectManualPayment(req.user.userId, id, input.reason);
  }

  @Post(':id/refund')
  @HttpCode(200)
  async refundPayment(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(z.object({ amount: z.number().positive().optional() }), body ?? {});
    return this.payments.adminRefundPayment(req.user.userId, id, input?.amount);
  }

  @Put('packages/:id')
  async updatePackage(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(packageUpdateSchema, body);
    return this.payments.adminUpdatePackage(req.user.userId, id, input);
  }
}
