import { z } from 'zod';

export const createConversationSchema = z.object({
  channel: z.enum(['PLATFORM_CHAT', 'WEB_CHAT', 'WHATSAPP', 'PROPERTY_ENQUIRY', 'SUPPORT']),
  subject: z.string().optional(),
  visitorId: z.string().optional(),
  listingId: z.string().optional(),
});

export const sendMessageSchema = z.object({
  body: z.string().min(1, 'Message body is required'),
  type: z
    .enum(['TEXT', 'INTERNAL_NOTE', 'AI_RESPONSE', 'SYSTEM', 'WHATSAPP_INBOUND', 'WHATSAPP_OUTBOUND'])
    .default('TEXT'),
  senderVisitorId: z.string().optional(),
});

export const assignConversationSchema = z.object({
  assignedToId: z.string().min(1, 'assignedToId is required'),
});

export const listConversationsSchema = z.object({
  status: z
    .enum(['OPEN', 'ACTIVE', 'NEEDS_HUMAN', 'RESOLVED', 'CLOSED'])
    .optional(),
  channel: z
    .enum(['PLATFORM_CHAT', 'WEB_CHAT', 'WHATSAPP', 'PROPERTY_ENQUIRY', 'SUPPORT'])
    .optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateConversationDto = z.infer<typeof createConversationSchema>;
export type SendMessageDto = z.infer<typeof sendMessageSchema>;
export type AssignConversationDto = z.infer<typeof assignConversationSchema>;
export type ListConversationsDto = z.infer<typeof listConversationsSchema>;
