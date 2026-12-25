/**
 * Task 14.5 — GET/PATCH /api/v1/notifications/preferences
 *
 * GET  returns the user's current notification-preference object (from
 *      preferencesJson) plus the vapidPublicKey so the client can subscribe.
 *
 * PATCH merges new per-event channel toggles and handles push subscription
 *       registration / removal.  Respects marketingConsentAt so marketing
 *       events cannot be enabled without consent (Requirement 17.4).
 */
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { SessionGuard } from '../common/session.guard';
import { PrismaService } from '../database/prisma.service';
import { patchPreferencesSchema } from './notifications.dto';

/** Events that require marketing consent before they can be enabled. */
const MARKETING_EVENTS = new Set([
  'SUBSCRIPTION_RENEWAL_REMINDER',
  'SAVED_SEARCH_MATCH',
  'PRICE_CHANGE',
]);

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('notifications/preferences')
@UseGuards(SessionGuard)
export class NotificationsController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * GET /api/v1/notifications/preferences
   * Returns current notification preferences and VAPID public key.
   */
  @Get()
  async getPreferences(
    @Req() req: FastifyRequest & { user?: { userId: string } },
  ) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: req.user!.userId },
      select: { preferencesJson: true, marketingConsentAt: true },
    });

    let prefs: Record<string, unknown>;
    try {
      prefs = JSON.parse(user.preferencesJson ?? '{}');
    } catch {
      prefs = {};
    }

    return {
      notificationPrefs: (prefs['notificationPrefs'] ?? {}) as Record<string, unknown>,
      marketingConsentGiven: !!user.marketingConsentAt,
      vapidPublicKey: process.env.VAPID_PUBLIC_KEY ?? null,
    };
  }

  /**
   * PATCH /api/v1/notifications/preferences
   * Merges preference updates; enforces consent on marketing channels.
   */
  @Patch()
  @HttpCode(200)
  async patchPreferences(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string } },
  ) {
    const dto = parseOrThrow(patchPreferencesSchema, body);
    const userId = req.user!.userId;

    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { preferencesJson: true, marketingConsentAt: true },
    });

    let prefs: Record<string, unknown>;
    try {
      prefs = JSON.parse(user.preferencesJson ?? '{}');
    } catch {
      prefs = {};
    }

    // Merge notification channel toggles
    if (dto.notificationPrefs) {
      const existing = (prefs['notificationPrefs'] ?? {}) as Record<string, unknown>;
      for (const [event, channels] of Object.entries(dto.notificationPrefs)) {
        // Block enabling marketing channels without consent
        if (MARKETING_EVENTS.has(event) && !user.marketingConsentAt) {
          const ch = channels as Record<string, boolean | undefined>;
          if (ch.email || ch.sms || ch.push || ch.inApp) {
            throw new BadRequestException(
              `Marketing consent is required to enable notifications for event: ${event}`,
            );
          }
        }
        existing[event] = { ...(existing[event] as object ?? {}), ...channels };
      }
      prefs['notificationPrefs'] = existing;
    }

    // Register a push subscription
    if (dto.pushSubscription) {
      const subs = ((prefs['pushSubscriptions'] as unknown[]) ?? []) as Array<{
        endpoint: string;
        keys: { p256dh: string; auth: string };
      }>;
      // Replace existing subscription for this endpoint or append
      const idx = subs.findIndex((s) => s.endpoint === dto.pushSubscription!.endpoint);
      if (idx >= 0) {
        subs[idx] = dto.pushSubscription;
      } else {
        subs.push(dto.pushSubscription);
      }
      prefs['pushSubscriptions'] = subs;
    }

    // Remove a push subscription by endpoint
    if (dto.removePushSubscription) {
      const subs = ((prefs['pushSubscriptions'] as unknown[]) ?? []) as Array<{
        endpoint: string;
      }>;
      prefs['pushSubscriptions'] = subs.filter(
        (s) => s.endpoint !== dto.removePushSubscription,
      );
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { preferencesJson: JSON.stringify(prefs) },
    });

    return {
      notificationPrefs: (prefs['notificationPrefs'] ?? {}) as Record<string, unknown>,
      marketingConsentGiven: !!user.marketingConsentAt,
    };
  }
}
