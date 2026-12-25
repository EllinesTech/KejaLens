import { z } from 'zod';

export const replyBodySchema = z.object({
  message: z.string().min(1).max(5000),
});

export const requestViewingBodySchema = z.object({
  viewingDate: z
    .string()
    .refine((v) => !isNaN(Date.parse(v)), { message: 'viewingDate must be a valid ISO date string' })
    .refine((v) => new Date(v) > new Date(), { message: 'viewingDate must be in the future' }),
});

export type ReplyBody = z.infer<typeof replyBodySchema>;
export type RequestViewingBody = z.infer<typeof requestViewingBodySchema>;
