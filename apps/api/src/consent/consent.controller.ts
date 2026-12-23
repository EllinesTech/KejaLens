import { BadRequestException, Body, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';

const consentBodySchema = z.object({
  categories: z.array(z.enum(['NECESSARY', 'FUNCTIONAL', 'ANALYTICS', 'ADVERTISING'])),
  policyVersion: z.string().min(1),
  visitorId: z.string().optional(),
});

@Controller('consent')
export class ConsentController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(201)
  async recordConsent(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string } },
  ) {
    const result = consentBodySchema.safeParse(body);
    if (!result.success) {
      throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
    }
    const { categories, policyVersion, visitorId } = result.data;
    await this.prisma.consentRecord.create({
      data: {
        userId: req.user?.userId,
        visitorId,
        categories: categories as never[],
        policyVersion,
      },
    });
    return { message: 'Consent recorded' };
  }
}
