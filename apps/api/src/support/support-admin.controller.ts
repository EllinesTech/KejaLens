import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { SupportService } from './support.service';
import { SessionGuard } from '../common/session.guard';
import { RolesGuard } from '../common/roles.guard';
import { Roles } from '../common/roles.decorator';

type AdminRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const ticketStatusValues = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_CUSTOMER',
  'ESCALATED',
  'RESOLVED',
  'CLOSED',
] as const;

const updateTicketSchema = z.object({
  status: z.enum(ticketStatusValues),
  assignedTo: z.string().optional(),
});

const addNoteSchema = z.object({
  note: z.string().min(1, 'Note cannot be empty'),
});

@Controller('admin/support')
@UseGuards(SessionGuard, RolesGuard)
@Roles('SUPPORT_ADMIN', 'SUPER_ADMIN')
export class SupportAdminController {
  constructor(private readonly support: SupportService) {}

  @Get('tickets')
  async listTickets() {
    return this.support.listAllTickets();
  }

  @Patch('tickets/:id')
  async updateTicket(@Param('id') id: string, @Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(updateTicketSchema, body);
    return this.support.updateTicketStatus({
      ticketId: id,
      status: input.status,
      assignedTo: input.assignedTo,
      actorId: req.user.userId,
    });
  }

  @Post('tickets/:id/note')
  @HttpCode(201)
  async addNote(@Param('id') id: string, @Body() body: unknown, @Req() req: AdminRequest) {
    const input = parseOrThrow(addNoteSchema, body);
    return this.support.addInternalNote({
      ticketId: id,
      actorId: req.user.userId,
      note: input.note,
    });
  }

  @Get('metrics')
  async getMetrics() {
    return this.support.getMetrics();
  }
}
