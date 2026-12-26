import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHmac } from 'crypto';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { MailService } from '../common/mail.service';
import { normalizePhone } from '../common/phone.util';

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
    const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN ?? '';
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

  async sendOutbound(to: string, text: string): Promise<void> {
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    const token = process.env.WHATSAPP_TOKEN;

    if (!phoneNumberId || !token) {
      this.logger.log(`[whatsapp:stub] to=${to} text=${text}`);
      return;
    }

    // 24-hour window check
    const conversation = await this.prisma.conversation.findFirst({
      where: {
        channel: 'WHATSAPP',
        participants: { some: { visitorId: to } },
      },
      include: {
        messages: {
          where: { type: 'WHATSAPP_INBOUND' },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (conversation?.messages?.[0]) {
      const lastInbound = conversation.messages[0].createdAt;
      const hoursSince = (Date.now() - lastInbound.getTime()) / (1000 * 60 * 60);
      if (hoursSince > 24) {
        this.logger.warn(
          `[whatsapp] Skipping outbound to ${to}: last inbound was ${hoursSince.toFixed(1)}h ago (>24h window)`,
        );
        return;
      }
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
    }
  }

  validateHmac(rawBody: string, signature: string): boolean {
    const token = process.env.WHATSAPP_TOKEN ?? '';
    if (!token) return true; // Skip validation when token not configured
    const expected = createHmac('sha256', token).update(rawBody).digest('hex');
    return `sha256=${expected}` === signature;
  }
}
