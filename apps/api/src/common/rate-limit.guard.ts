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
    const res = context.switchToHttp().getResponse<{
      header: (name: string, value: string) => unknown;
    }>();
    const now = new Date();
    const windowStart = new Date(Math.floor(now.getTime() / (options.window * 1000)) * options.window * 1000);

    const defaultKeyFn = (r: FastifyRequest) =>
      `${r.ip}:${context.getHandler().name}`;
    const key = (options.keyFn ?? defaultKeyFn)(req);

    const existing = await this.prisma.rateLimitCounter.findUnique({
      where: { key_windowStart: { key, windowStart } },
    });

    if (existing && existing.count >= options.max) {
      const windowEndMs = windowStart.getTime() + options.window * 1000;
      const retryAfterSec = Math.max(1, Math.ceil((windowEndMs - now.getTime()) / 1000));
      res.header('Retry-After', String(retryAfterSec));
      throw new HttpException(
        { message: 'Too many requests', retryAfter: retryAfterSec },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    await this.prisma.rateLimitCounter.upsert({
      where: { key_windowStart: { key, windowStart } },
      create: { key, windowStart, count: 1 },
      update: { count: { increment: 1 } },
    });

    return true;
  }
}
