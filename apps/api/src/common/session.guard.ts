import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes } from 'crypto';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const http = context.switchToHttp();
    const req = http.getRequest<FastifyRequest & { user?: { userId: string; roles: string[] } }>();
    const res = http.getResponse<FastifyReply>();

    const rawToken: string | undefined =
      (req.cookies as Record<string, string | undefined>)?.['kejalens_session'];

    if (!rawToken) {
      throw new UnauthorizedException('Authentication required');
    }

    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const now = new Date();

    const session = await this.prisma.session.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        absoluteExpiresAt: { gt: now },
        expiresAt: { gt: now },
      },
      include: {
        user: {
          include: { roles: true },
        },
      },
    });

    if (!session) {
      throw new UnauthorizedException('Session invalid or expired');
    }

    // Idle rotation: if lastSeenAt is older than 24h, issue new token
    const idleThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    if (!session.lastSeenAt || session.lastSeenAt < idleThreshold) {
      const newRawToken = randomBytes(32).toString('hex');
      const newTokenHash = createHash('sha256').update(newRawToken).digest('hex');
      const newExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      await this.prisma.$transaction([
        this.prisma.session.update({
          where: { id: session.id },
          data: { revokedAt: now },
        }),
        this.prisma.session.create({
          data: {
            userId: session.userId,
            tokenHash: newTokenHash,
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

      res.setCookie('kejalens_session', newRawToken, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
      });
    } else {
      await this.prisma.session.update({
        where: { id: session.id },
        data: { lastSeenAt: now },
      });
    }

    req.user = {
      userId: session.userId,
      roles: session.user.roles.map((r) => r.role),
    };

    return true;
  }
}
