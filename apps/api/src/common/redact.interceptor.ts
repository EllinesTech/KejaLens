import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

const REDACTED_KEYS = new Set(['passwordHash', 'tokenHash', 'codeHash', 'totpSecretEncrypted', 'openaiApiKey', 'accessToken', 'whatsappToken', 'token']);

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!REDACTED_KEYS.has(k)) {
        result[k] = redact(v);
      }
    }
    return result;
  }
  return value;
}

@Injectable()
export class RedactInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(map(redact));
  }
}
