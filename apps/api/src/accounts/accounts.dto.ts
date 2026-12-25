import { z } from 'zod';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export const updateMeBodySchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
  phone: z.string().regex(E164_REGEX).optional(),
});

export const savedSearchBodySchema = z.object({
  criteriaJson: z.string().min(2),
});

export const updateSavedSearchBodySchema = z.object({
  alertEnabled: z.boolean().optional(),
  name: z.string().max(120).optional(),
}).refine((d) => d.alertEnabled !== undefined || d.name !== undefined, {
  message: 'At least one of alertEnabled or name must be provided',
});

export const availabilityBodySchema = z.object({
  availability: z.enum(['AVAILABLE', 'LET_AGREED', 'SOLD_STC', 'UNAVAILABLE']),
});
