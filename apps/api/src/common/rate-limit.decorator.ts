import { SetMetadata } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';

export interface RateLimitOptions {
  window: number;
  max: number;
  keyFn?: (req: FastifyRequest) => string;
}

export const RATE_LIMIT_KEY = 'rate_limit';

export const RateLimit = (options: RateLimitOptions) => SetMetadata(RATE_LIMIT_KEY, options);
