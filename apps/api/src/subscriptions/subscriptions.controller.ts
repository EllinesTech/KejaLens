import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { SubscriptionsService } from './subscriptions.service';
import { SessionGuard } from '../common/session.guard';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

const adminGrantSchema = z.object({
  userId: z.string().optional(),
  orgId: z.string().optional(),
  packageCode: z.string().min(1),
  source: z.literal('ADMIN_GRANT'),
});

@Controller()
export class SubscriptionsController {
  constructor(private readonly subscriptions: SubscriptionsService) {}

  @Get('subscriptions/packages')
  async getPackages() {
    return this.subscriptions.getPackages();
  }

  @Post('admin/subscriptions')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(201)
  async adminGrant(@Body() body: unknown) {
    const input = parseOrThrow(adminGrantSchema, body);
    return this.subscriptions.adminGrantSubscription(input);
  }

  @Post('admin/subscriptions/:id/cancel')
  @UseGuards(SessionGuard, RolesGuard)
  @Roles('ADMIN')
  @HttpCode(200)
  async cancelSubscription(@Param('id') id: string) {
    return this.subscriptions.cancelSubscription(id);
  }
}
