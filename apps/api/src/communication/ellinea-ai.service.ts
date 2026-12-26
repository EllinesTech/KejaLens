import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';

const UNAVAILABLE_REPLY =
  'Ellinea is currently unavailable. A member of our team will respond shortly. You can also reach us on WhatsApp at +254 748 255 466.';

const SYSTEM_PROMPT =
  'You are Ellinea, the KejaLens AI assistant. Help users find properties, understand the platform, and navigate their account. Never invent listing prices, availability, or property details. Always offer to connect to a human agent when you cannot help.';

@Injectable()
export class EllineaAiService {
  private readonly logger = new Logger(EllineaAiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationService,
    private readonly messages: MessageService,
  ) {}

  async chat(
    conversationId: string,
    userMessage: string,
    userId?: string,
    visitorId?: string,
  ): Promise<{ text: string; unavailable?: boolean }> {
    // Store the user message
    await this.messages.sendMessage(
      conversationId,
      userId ?? null,
      visitorId ?? null,
      userMessage,
      'TEXT',
    );

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      await this.messages.sendMessage(
        conversationId,
        null,
        null,
        UNAVAILABLE_REPLY,
        'AI_RESPONSE',
      );
      return { text: UNAVAILABLE_REPLY, unavailable: true };
    }

    // Load last 10 messages for context
    const history = await this.messages.listMessages(conversationId, undefined, 10);

    try {
      // Dynamic import to avoid startup failure when key is absent
      const { default: OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey });

      const contextMessages = history.map((m) => ({
        role: (m.type === 'AI_RESPONSE' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: m.body,
      }));

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...contextMessages,
        ],
      });

      const reply = response.choices[0]?.message?.content ?? UNAVAILABLE_REPLY;

      await this.messages.sendMessage(conversationId, null, null, reply, 'AI_RESPONSE');

      return { text: reply };
    } catch (err) {
      this.logger.error('OpenAI request failed', err);
      await this.messages.sendMessage(
        conversationId,
        null,
        null,
        UNAVAILABLE_REPLY,
        'AI_RESPONSE',
      );
      return { text: UNAVAILABLE_REPLY, unavailable: true };
    }
  }
}
