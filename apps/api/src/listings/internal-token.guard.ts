import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { getEnv } from '../config/env';

const INTERNAL_TOKEN_HEADER = 'x-internal-token';

/**
 * Restricts mutating listing routes to internal seed/admin callers.
 * Requests must carry x-internal-token matching INTERNAL_API_TOKEN.
 */
@Injectable()
export class InternalTokenGuard implements CanActivate {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
    }>();
    const header = request.headers[INTERNAL_TOKEN_HEADER];
    const token = Array.isArray(header) ? header[0] : header;

    if (!token || token !== getEnv().INTERNAL_API_TOKEN) {
      throw new UnauthorizedException('Missing or invalid internal token');
    }
    return true;
  }
}
