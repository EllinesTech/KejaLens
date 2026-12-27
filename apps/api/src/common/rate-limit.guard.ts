import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { PrismaService } from '../database/prisma.service';
import { RATE_LIMIT_KEY, RateLimitOptions } from './rate-limit.decorator';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions | undefined>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!options) {
      return true;
    }

    const req = context.switchToHttp().getRequest<FastifyRequest>();
    const now = new Date();
    const windowStart = new Date(
      Math.floor(now.getTime() / (options.window * 1000)) * options.window * 1000,
    );

    const defaultKeyFn = (r: FastifyRequest) => `${r.ip}:${context.getHandler().name}`;
    const key = (options.keyFn ?? defaultKeyFn)(req);

    // Atomic increment: attempt to increment a row that is under the cap.
    // When zero rows match (either absent or already at the cap), we
    // distinguish the two cases.
    const updated = await this.prisma.rateLimitCounter.updateMany({
      where: { key, windowStart, count: { lt: options.max } },
      data: { count: { increment: 1 } },
    });

    if (updated.count > 0) {
      // Successfully incremented an existing under-cap row.
      return true;
    }

    // No row was updated. Try to create one (handles the "row absent" case).
    try {
      await this.prisma.rateLimitCounter.create({
        data: { key, windowStart, count: 1 },
      });
      return true;
    } catch {
      // Creation failed — the row exists and was already at the cap when we
      // ran updateMany. Reject the request.
      throw new HttpException({ retryAfter: options.window }, HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
