import { BadRequestException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { MailService } from '../common/mail.service';
import { normalizePhone } from '../common/phone.util';
import { getEnv } from '../config/env';

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationService,
    private readonly messages: MessageService,
    private readonly mail: MailService,
  ) {}

  verifyWebhook(mode: string, token: string, challenge: string): string {
    const verifyToken = getEnv().WHATSAPP_VERIFY_TOKEN ?? '';
    if (mode === 'subscribe' && token === verifyToken) {
      return challenge;
    }
    throw new UnauthorizedException('WhatsApp webhook verification failed');
  }

  async processInbound(payload: unknown): Promise<void> {
    try {
      const entry = (payload as { entry?: unknown[] })?.entry?.[0];
      const change = (entry as { changes?: unknown[] })?.changes?.[0];
      const value = (change as { value?: unknown })?.value;
      const messages = (value as { messages?: unknown[] })?.messages;
      if (!Array.isArray(messages) || messages.length === 0) return;

      const msg = messages[0] as Record<string, unknown>;
      const rawFrom = msg['from'] as string | undefined;
      const whatsappMessageId = msg['id'] as string | undefined;
      const textBody = (msg['text'] as { body?: string } | undefined)?.body ?? '';

      if (!rawFrom || !whatsappMessageId || !textBody) return;

      const normalizedPhone = normalizePhone(rawFrom) ?? rawFrom.replace(/^(\+|00)/, '');

      // Find existing WHATSAPP conversation for this visitor or create one
      let conversation = await this.prisma.conversation.findFirst({
        where: {
          channel: 'WHATSAPP',
          participants: { some: { visitorId: normalizedPhone } },
        },
      });

      if (!conversation) {
        conversation = await this.conversations.createConversation({
          channel: 'WHATSAPP',
          visitorId: normalizedPhone,
        });
        // Add visitor participant
        await this.prisma.conversationParticipant.create({
          data: {
            conversationId: conversation.id,
            visitorId: normalizedPhone,
            role: 'CUSTOMER',
          },
        });
      }

      // Upsert message to avoid duplicates on retry
      await this.prisma.message.upsert({
        where: { whatsappMessageId },
        create: {
          conversationId: conversation.id,
          senderVisitorId: normalizedPhone,
          type: 'WHATSAPP_INBOUND',
          body: textBody,
          whatsappMessageId,
        },
        update: {},
      });

      // Update conversation updatedAt
      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      });
    } catch (err) {
      this.logger.error('Failed to process inbound WhatsApp message', err);
    }
  }

  async sendOutbound(to: string, text: string, messageDbId?: string): Promise<void> {
    const { WHATSAPP_PHONE_NUMBER_ID: phoneNumberId, WHATSAPP_TOKEN: token } = getEnv();

    if (!phoneNumberId || !token) {
      this.logger.log(`[whatsapp:stub] to=${to} text=${text}`);
      return;
    }

    const url = `https://graph.facebook.com/v18.0/${phoneNumberId}/messages`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: text },
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      this.logger.error(`[whatsapp] Send failed: ${response.status} ${body}`);
      if (messageDbId) {
        try {
          await this.prisma.message.update({
            where: { id: messageDbId },
            data: { status: 'FAILED' },
          });
        } catch (dbErr) {
          this.logger.error('[whatsapp] Failed to update message status to FAILED', dbErr);
        }
      }
      return;
    }

    if (messageDbId) {
      try {
        await this.prisma.message.update({
          where: { id: messageDbId },
          data: { status: 'SENT' },
        });
      } catch (dbErr) {
        this.logger.error('[whatsapp] Failed to update message status to SENT', dbErr);
      }
    }
  }

  /**
   * Check idempotency and 24-h window, then send an outbound message for a conversation.
   * Looks up the WhatsApp visitor phone from the conversation's participants.
   */
  async sendOutboundForConversation(
    conversationId: string,
    text: string,
    senderId: string,
  ): Promise<void> {
    // Idempotency: if same body was already sent in the last 60 s, skip
    const sixtySecondsAgo = new Date(Date.now() - 60_000);
    const recentDuplicate = await this.prisma.message.findFirst({
      where: {
        conversationId,
        type: 'WHATSAPP_OUTBOUND',
        status: 'SENT',
        body: text,
        createdAt: { gte: sixtySecondsAgo },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (recentDuplicate) {
      this.logger.log(
        `[whatsapp] Duplicate outbound skipped for conversation=${conversationId}`,
      );
      return;
    }

    // 24-hour window enforcement: find most recent inbound message
    const lastInbound = await this.prisma.message.findFirst({
      where: { conversationId, type: 'WHATSAPP_INBOUND' },
      orderBy: { createdAt: 'desc' },
    });

    if (!lastInbound) {
      throw new BadRequestException(
        '24-hour messaging window has expired; use a template message.',
      );
    }

    const hoursSince = (Date.now() - lastInbound.createdAt.getTime()) / (1000 * 60 * 60);
    if (hoursSince > 24) {
      throw new BadRequestException(
        '24-hour messaging window has expired; use a template message.',
      );
    }

    // Get visitor phone number from conversation participants
    const participant = await this.prisma.conversationParticipant.findFirst({
      where: { conversationId, visitorId: { not: null } },
    });

    if (!participant?.visitorId) {
      this.logger.warn(
        `[whatsapp] No visitor participant found for conversation=${conversationId}`,
      );
      return;
    }

    // Create the outbound message record first (defaults to SENT; updated to FAILED if send fails)
    const message = await this.prisma.message.create({
      data: {
        conversationId,
        senderId,
        type: 'WHATSAPP_OUTBOUND',
        body: text,
      },
    });

    await this.sendOutbound(participant.visitorId, text, message.id);
  }

  validateHmac(rawBody: string, signature: string): boolean {
    const token = getEnv().WHATSAPP_TOKEN ?? '';
    if (!token) {
      if (process.env.NODE_ENV === 'production') {
        throw new UnauthorizedException('WhatsApp HMAC token not configured');
      }
      return true; // Skip validation in non-production when token not configured
    }
    const expected = createHmac('sha256', token).update(rawBody).digest('hex');
    return `sha256=${expected}` === signature;
  }
}
