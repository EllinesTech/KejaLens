/**
 * Task 14.5 — DTOs for GET/PATCH /api/v1/notifications/preferences
 */
import { z } from 'zod';

const channelPrefsSchema = z.object({
  email: z.boolean().optional(),
  sms: z.boolean().optional(),
  inApp: z.boolean().optional(),
  push: z.boolean().optional(),
});

const notificationEventSchema = z.enum([
  'REGISTRATION',
  'EMAIL_VERIFICATION',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'NEW_ENQUIRY',
  'NEW_MESSAGE',
  'VIEWING_CONFIRMED',
  'PAYMENT_CONFIRMED',
  'SUBSCRIPTION_RENEWAL_REMINDER',
  'LISTING_EXPIRY_WARNING',
  'PRICE_CHANGE',
  'SAVED_SEARCH_MATCH',
  'SECURITY_EVENT',
  'PASSWORD_CHANGE',
  'SUPPORT_TICKET_UPDATE',
]);

export const patchPreferencesSchema = z.object({
  /** Per-event channel toggles. */
  notificationPrefs: z.record(notificationEventSchema, channelPrefsSchema).optional(),
  /** Explicit web-push subscription to register/replace. */
  pushSubscription: z
    .object({
      endpoint: z.string().url(),
      keys: z.object({
        p256dh: z.string(),
        auth: z.string(),
      }),
    })
    .optional(),
  /** Remove a push subscription by endpoint. */
  removePushSubscription: z.string().url().optional(),
});

export type PatchPreferencesDto = z.infer<typeof patchPreferencesSchema>;
