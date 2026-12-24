import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { PrismaService } from '../database/prisma.service';
import { getEnv } from '../config/env';
import { verifyAccessToken } from './jwt.util';

export const REFRESH_COOKIE = 'kejalens_refresh';
/** Legacy opaque-session cookie kept readable so pre-rotation cookies keep working. */
export const LEGACY_SESSION_COOKIE = 'kejalens_session';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export interface RequestUser {
  userId: string;
  sessionId: string;
  roles: string[];
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const req = http.getRequest<FastifyRequest & { user?: RequestUser }>();
    const res = http.getResponse<FastifyReply>();

    // Check for bearer token in Authorization header first.
    const authHeader = req.headers['authorization'];
    const bearer =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length)
        : undefined;

    if (bearer) {
      await this.authenticateWithAccessToken(bearer, req);
      return true;
    }

    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const rawToken = cookies?.[REFRESH_COOKIE] ?? cookies?.[LEGACY_SESSION_COOKIE];
    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }
    await this.authenticateWithRefreshToken(rawToken, req, res);
    return true;
  }

  private async authenticateWithAccessToken(
    token: string,
    req: FastifyRequest & { user?: RequestUser },
  ): Promise<void> {
    const env = getEnv();
    const payload = verifyAccessToken(token, env.SESSION_SECRET);
    if (!payload) {
      throw new UnauthorizedException('Access token invalid or expired');
    }
    const now = new Date();
    const session = await this.prisma.session.findUnique({
      where: { id: payload.sid },
      include: { user: { include: { roleAssignments: true } } },
    });
    if (
      !session ||
      session.userId !== payload.sub ||
      session.revokedAt ||
      session.expiresAt <= now ||
      session.absoluteExpiresAt <= now
    ) {
      throw new UnauthorizedException('Session invalid or expired');
    }
    // Binding check: the issued access token's hash must still be the one the
    // session row tracks. Refresh/logout replace it, so stolen access tokens
    // die as soon as the legitimate user rotates or signs out.
    if (session.refreshToken !== sha256(token)) {
      throw new UnauthorizedException('Access token superseded');
    }
    req.user = {
      userId: session.userId,
      sessionId: session.id,
      roles: [session.user.role, ...session.user.roleAssignments.map((r) => r.role)],
    };
  }

  private async authenticateWithRefreshToken(
    rawToken: string,
    req: FastifyRequest & { user?: RequestUser },
    res: FastifyReply,
  ): Promise<void> {
    const tokenHash = sha256(rawToken);
    const now = new Date();
    const session = await this.prisma.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        absoluteExpiresAt: { gt: now },
        expiresAt: { gt: now },
      },
      include: { user: { include: { roleAssignments: true } } },
    });
    if (!session) {
      throw new UnauthorizedException('Session invalid or expired');
    }

    // Idle rotation: if lastSeenAt is older than 24h, issue a new refresh token.
    const idleThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    if (!session.lastSeenAt || session.lastSeenAt < idleThreshold) {
      const newRawToken = randomBytes(32).toString('hex');
      const newTokenHash = sha256(newRawToken);
      const newExpiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      await this.prisma.$transaction([
        this.prisma.session.update({
          where: { id: session.id },
          data: { revokedAt: now },
        }),
        this.prisma.session.create({
          data: {
            userId: session.userId,
            tokenHash: newTokenHash,
            refreshToken: newTokenHash,
            createdAt: now,
            lastSeenAt: now,
            rotatedAt: now,
            expiresAt: newExpiresAt,
            absoluteExpiresAt: session.absoluteExpiresAt,
            ipHash: session.ipHash,
            userAgentTrunc: session.userAgentTrunc,
          },
        }),
      ]);
      res.setCookie(REFRESH_COOKIE, newRawToken, cookieOptions());
      res.clearCookie(LEGACY_SESSION_COOKIE, { path: '/' });
    } else {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      });
    }

    req.user = {
      userId: session.userId,
      sessionId: session.id,
      roles: [session.user.role, ...session.user.roleAssignments.map((r) => r.role)],
    };
  }
}

export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  };
}
