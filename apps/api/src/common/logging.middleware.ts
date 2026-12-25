import { Injectable, NestMiddleware } from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'crypto';

/** Body field names that must never appear in logs. */
const PII_FIELD_PATTERN = /email|phone|password|name|address|token/i;

/** Sanitise a request body object, removing any keys that match PII_FIELD_PATTERN. */
function sanitiseBody(body: unknown): unknown {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return undefined;
  }
  const sanitised: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!PII_FIELD_PATTERN.test(key)) {
      sanitised[key] = value;
    }
  }
  return sanitised;
}

/**
 * LoggingMiddleware
 *
 * Logs each HTTP request as a single-line structured JSON object to stdout.
 * The log record contains: timestamp, method, path, statusCode, durationMs, requestId.
 *
 * Fields explicitly excluded from logs:
 *   - Authorization header (and all other request headers)
 *   - Any body field whose name matches /email|phone|password|name|address|token/i
 *
 * Compatible with Cloudflare Workers / container log aggregation (one JSON
 * object per line, written to stdout via process.stdout.write).
 */
@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  use(req: FastifyRequest, res: FastifyReply, next: () => void): void {
    const start = Date.now();

    // Attach a request ID so log entries can be correlated to a single request.
    const requestId =
      (req.headers as Record<string, string | undefined>)['x-request-id'] ??
      randomUUID();

    // Strip query string from path before logging.
    const path = req.url?.split('?')[0] ?? '/';

    res.raw.on('finish', () => {
      const record = {
        timestamp: new Date().toISOString(),
        requestId,
        method: req.method,
        path,
        statusCode: res.raw.statusCode,
        durationMs: Date.now() - start,
      };

      process.stdout.write(JSON.stringify(record) + '\n');
    });

    next();
  }
}
