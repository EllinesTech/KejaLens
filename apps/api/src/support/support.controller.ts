import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { SupportService } from './support.service';
import { SessionGuard } from '../common/session.guard';

type AuthRequest = FastifyRequest & { user: { userId: string; roles: string[] } };

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const createTicketSchema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters'),
  message: z.string().min(20, 'Message must be at least 20 characters'),
  category: z.string().optional(),
});

@Controller('support/tickets')
@UseGuards(SessionGuard)
export class SupportController {
  constructor(private readonly support: SupportService) {}

  @Post()
  @HttpCode(201)
  async createTicket(@Body() body: unknown, @Req() req: AuthRequest) {
    const input = parseOrThrow(createTicketSchema, body);
    return this.support.createTicket({ userId: req.user.userId, ...input });
  }

  @Get()
  async listTickets(@Req() req: AuthRequest) {
    return this.support.listUserTickets(req.user.userId);
  }

  @Get(':id')
  async getTicket(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.support.getTicket(req.user.userId, id);
  }
}
