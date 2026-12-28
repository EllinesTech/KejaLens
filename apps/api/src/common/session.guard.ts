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

/**
 * Verified bearer-token authentication shared by SessionGuard (required auth)
 * and OptionalSessionGuard (public endpoints with anonymous fallback).
 * Signature, expiry, session validity and token-binding are all enforced;
 * invalid, expired, forged or superseded tokens throw UnauthorizedException.
 */
export async function authenticateBearerAccessToken(
  prisma: PrismaService,
  token: string,
): Promise<RequestUser> {
  const env = getEnv();
  const payload = verifyAccessToken(token, env.SESSION_SECRET);
  if (!payload) {
    throw new UnauthorizedException('Access token invalid or expired');
  }
  const now = new Date();
  const session = await prisma.session.findUnique({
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
  return {
    userId: session.userId,
    sessionId: session.id,
    roles: [session.user.role, ...session.user.roleAssignments.map((r) => r.role)],
  };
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
    req.user = await authenticateBearerAccessToken(this.prisma, token);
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

/**
 * Optional authentication guard for public endpoints that must keep working
 * for anonymous visitors (e.g. Ellinea web chat). A request with no bearer
 * token passes through anonymously; a request presenting a bearer token is
 * authenticated with the same verified checks SessionGuard applies, and any
 * invalid, expired, forged or superseded token is rejected with 401 so it can
 * never be used to impersonate another participant.
 */
@Injectable()
export class OptionalSessionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<FastifyRequest & { user?: RequestUser }>();
    const authHeader = req.headers['authorization'];
    const bearer =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice('Bearer '.length)
        : undefined;
    if (!bearer) return true;
    req.user = await authenticateBearerAccessToken(this.prisma, bearer);
    return true;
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
