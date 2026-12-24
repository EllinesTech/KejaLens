import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { FastifyReply } from 'fastify';

/** Maps ThrottlerException to 429 with a Retry-After header (Fastify does not add one itself). */
@Catch(ThrottlerException)
export class ThrottlerExceptionFilter implements ExceptionFilter {
  catch(_exception: ThrottlerException, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<FastifyReply>();
    const retryAfterSeconds = 900; // matches the 15-minute auth throttler window
    res
      .status(429)
      .header('Retry-After', retryAfterSeconds)
      .send({
        statusCode: 429,
        message: 'Too many requests. Please retry later.',
        retryAfter: retryAfterSeconds,
      });
  }
}

export const AUTH_THROTTLER_NAME = 'auth-login';
export const AUTH_THROTTLER_TTL_MS = 15 * 60 * 1000;
export const AUTH_THROTTLER_LIMIT = 5;
