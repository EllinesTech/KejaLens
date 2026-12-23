import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { OrganizationsService } from './organizations.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';

type AuthedRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const createOrgSchema = z.object({
  name: z.string().min(1).max(200),
  kind: z.enum(['AGENCY', 'DEVELOPER', 'CORPORATE']),
});

const addMemberSchema = z.object({
  userId: z.string().min(1),
  orgRole: z.enum(['ADMIN', 'AGENT', 'VIEWER']),
});

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly orgs: OrganizationsService) {}

  @Post()
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('AGENCY')
  async create(@Req() req: AuthedRequest, @Body() body: unknown) {
    const input = parseOrThrow(createOrgSchema, body);
    return this.orgs.createOrg(req.user.userId, input);
  }

  @Get(':id')
  async getOrg(@Param('id') id: string) {
    return this.orgs.getOrg(id);
  }

  @Patch(':id')
  @UseGuards(SessionGuard)
  async updateOrg(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseOrThrow(z.object({ name: z.string().min(1).optional() }), body);
    return this.orgs.updateOrg(req.user.userId, id, input);
  }

  @Get(':id/members')
  @UseGuards(SessionGuard)
  async getMembers(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.orgs.getMembers(req.user.userId, id);
  }

  @Post(':id/members')
  @UseGuards(SessionGuard)
  async addMember(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const input = parseOrThrow(addMemberSchema, body);
    return this.orgs.addMember(req.user.userId, id, input.userId, input.orgRole);
  }

  @Delete(':id/members/:userId')
  @UseGuards(SessionGuard)
  async removeMember(
    @Req() req: AuthedRequest,
    @Param('id') id: string,
    @Param('userId') targetUserId: string,
  ) {
    await this.orgs.removeMember(req.user.userId, id, targetUserId);
    return { message: 'Member removed' };
  }
}
