import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { PrismaService } from '../database/prisma.service';
import { RATE_LIMIT_KEY, RateLimitOptions } from './rate-limit.decorator';

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);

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
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        // Unique violation: the row exists, but that does not imply the cap
        // was reached — a concurrent request may have just created the window
        // row at count 1. Retry the guarded increment, then verify the row's
        // count against the cap before rejecting.
        const retried = await this.prisma.rateLimitCounter.updateMany({
          where: { key, windowStart, count: { lt: options.max } },
          data: { count: { increment: 1 } },
        });
        if (retried.count > 0) return true;
        try {
          const row = await this.prisma.rateLimitCounter.findUnique({
            where: { key_windowStart: { key, windowStart } },
            select: { count: true },
          });
          if (row && row.count >= options.max) {
            throw new HttpException({ retryAfter: options.window }, HttpStatus.TOO_MANY_REQUESTS);
          }
        } catch (verifyErr) {
          if (verifyErr instanceof HttpException) throw verifyErr;
          this.logger.warn('Rate-limit verification failed', verifyErr);
        }
        return true;
      }
      // Transient accounting failure (or a lost concurrent-create race that is
      // not a unique violation): the request was never counted, so allow it
      // rather than answering an uncounted request with 429.
      this.logger.warn('Rate-limit accounting failed', err);
      return true;
    }
  }
}
