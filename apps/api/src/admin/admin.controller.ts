import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { createHash } from 'crypto';
import { z } from 'zod';
import { AdminService } from './admin.service';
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

@Controller('admin')
@UseGuards(SessionGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  // --- Users ---
  @Get('users')
  async listUsers(@Query('page') page?: string, @Query('status') status?: string) {
    return this.admin.listUsers(page ? parseInt(page, 10) : 1, 20, status);
  }

  @Post('users/:id/suspend')
  @HttpCode(200)
  async suspendUser(@Param('id') id: string, @Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(z.object({ reason: z.string().min(1) }), body);
    await this.admin.suspendUser(req.user.userId, id, input.reason);
    return { message: 'Suspended' };
  }

  @Post('users/:id/reinstate')
  @HttpCode(200)
  async reinstateUser(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.reinstateUser(req.user.userId, id);
    return { message: 'Reinstated' };
  }

  @Post('users/:id/mfa-enforce')
  @HttpCode(200)
  async enforceUserMfa(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.enforceUserMfa(req.user.userId, id);
    return { message: 'MFA enforcement enabled for next login' };
  }
  @Post('users/:id/roles')
  @HttpCode(200)
  async updateUserRoles(@Param('id') id: string, @Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({ add: z.array(z.string()).default([]), remove: z.array(z.string()).default([]) }),
      body,
    );
    await this.admin.updateUserRoles(req.user.userId, id, input.add, input.remove, req.user.roles);
    return { message: 'Roles updated' };
  }

  // --- Verifications ---
  @Get('verifications')
  async listVerifications(@Query('page') page?: string) {
    return this.admin.listVerifications(page ? parseInt(page, 10) : 1);
  }

  @Post('verifications/:id/approve')
  @HttpCode(200)
  async approveVerification(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.approveVerification(req.user.userId, id);
    return { message: 'Approved' };
  }

  @Post('verifications/:id/reject')
  @HttpCode(200)
  async rejectVerification(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(z.object({ reason: z.string().min(1) }), body);
    await this.admin.rejectVerification(req.user.userId, id, input.reason);
    return { message: 'Rejected' };
  }

  @Post('verifications/:id/revoke')
  @HttpCode(200)
  async revokeVerification(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.revokeVerification(req.user.userId, id);
    return { message: 'Revoked' };
  }

  @Get('documents/:id')
  async getDocument(@Param('id') id: string, @Req() req: AdminRequest, @Res() res: FastifyReply) {
    const ipHash = createHash('sha256')
      .update(req.ip ?? '')
      .digest('hex');
    const { buf, mimeType } = await this.admin.getDocumentBytes(req.user.userId, id, ipHash);
    res.header('Content-Type', mimeType);
    res.header('Content-Disposition', 'inline');
    res.send(buf);
  }

  // --- Listings ---
  @Get('listings')
  async listListings(@Query('page') page?: string, @Query('status') status?: string) {
    return this.admin.listListings(page ? parseInt(page, 10) : 1, 20, status);
  }

  @Post('listings/:id/publish')
  @HttpCode(200)
  async publishListing(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.publishListing(req.user.userId, id);
    return { message: 'Published' };
  }

  @Post('listings/:id/reject')
  @HttpCode(200)
  async rejectListing(@Param('id') id: string, @Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(z.object({ reason: z.string().min(1) }), body);
    await this.admin.rejectListing(req.user.userId, id, input.reason);
    return { message: 'Rejected' };
  }

  @Post('listings/:id/suspend')
  @HttpCode(200)
  async suspendListing(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.suspendListing(req.user.userId, id);
    return { message: 'Suspended' };
  }

  @Post('listings/:id/reinstate')
  @HttpCode(200)
  async reinstateListing(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.reinstateListing(req.user.userId, id);
    return { message: 'Reinstated' };
  }

  // --- DSR ---
  @Get('dsr')
  async listDsr(@Query('page') page?: string) {
    return this.admin.listDsr(page ? parseInt(page, 10) : 1);
  }

  @Post('dsr/:id/complete')
  @HttpCode(200)
  async completeDsr(@Param('id') id: string, @Req() req: AdminRequest) {
    await this.admin.completeDsr(req.user.userId, id);
    return { message: 'DSR completed' };
  }

  // --- Security ---
  @Get('security/audit')
  async listAuditEvents(@Query('page') page?: string) {
    return this.admin.listAuditEvents(page ? parseInt(page, 10) : 1);
  }

  @Get('flags')
  async listFlags(@Query('page') page?: string) {
    return this.admin.listFlags(page ? parseInt(page, 10) : 1);
  }

  // --- Phone deny rules ---
  @Get('phone-deny-rules')
  async listPhoneDenyRules() {
    return this.admin.listPhoneDenyRules();
  }

  @Post('phone-deny-rules')
  @HttpCode(201)
  async createPhoneDenyRule(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({ pattern: z.string().min(1), reason: z.string().min(1) }),
      body,
    );
    return this.admin.createPhoneDenyRule(input, req.user.userId);
  }

  @Patch('phone-deny-rules/:id')
  async updatePhoneDenyRule(
    @Param('id') id: string,
    @Body() body: unknown,
    @Req() req: AdminRequest,
  ) {
    const input = parseOrThrow(
      z.object({ active: z.boolean().optional(), reason: z.string().optional() }),
      body,
    );
    return this.admin.updatePhoneDenyRule(id, input, req.user.userId);
  }

  // --- Employees ---
  @Get('employees')
  async listEmployees() {
    return this.admin.listEmployees();
  }

  @Post('employees/invite')
  @HttpCode(201)
  async inviteEmployee(@Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(
      z.object({
        email: z.string().email('Valid email required'),
        fullName: z.string().min(2, 'Full name required'),
      }),
      body,
    );
    return this.admin.inviteEmployee(req.user.userId, input);
  }
}
