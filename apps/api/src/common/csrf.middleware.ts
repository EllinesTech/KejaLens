import { Injectable, NestMiddleware, UnauthorizedException } from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { randomBytes } from 'crypto';

/** Routes exempt from CSRF validation (webhook callbacks). */
const CSRF_EXEMPT = new Set([
  '/api/v1/payments/paystack/webhook',
  '/api/v1/payments/paypal/webhook',
  '/api/v1/whatsapp/webhook',
]);

const STATE_MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Double-submit cookie CSRF protection.
 *
 * GET /api/v1/csrf-token: issues a fresh token (HttpOnly cookie + JSON body).
 * All POST/PUT/PATCH/DELETE (except CSRF_EXEMPT): requires X-CSRF-Token header
 * matching the csrf_token cookie value.
 */
@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  use(req: FastifyRequest, res: FastifyReply, next: () => void): void {
    const path = req.url?.split('?')[0] ?? '';
    const method = (req.method ?? '').toUpperCase();

    // Issue a new token on the dedicated endpoint.
    if (method === 'GET' && path === '/api/v1/csrf-token') {
      const token = randomBytes(32).toString('hex');
      res.setCookie('csrf_token', token, {
        httpOnly: true,
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
      });
      res.send({ csrfToken: token });
      return;
    }

    // Skip validation for safe methods and exempt webhook routes.
    if (!STATE_MUTATING_METHODS.has(method) || CSRF_EXEMPT.has(path)) {
      next();
      return;
    }

    // Validate double-submit: header must match cookie.
    const cookies = (req.cookies ?? {}) as Record<string, string | undefined>;
    const cookieToken = cookies['csrf_token'];
    const headerToken = (req.headers as Record<string, string | undefined>)['x-csrf-token'];

    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      throw new UnauthorizedException('CSRF token mismatch');
    }

    next();
  }
}
