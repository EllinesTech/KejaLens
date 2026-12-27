import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { ListingsService } from '../listings/listings.service';

const UNAVAILABLE_REPLY =
  'Ellinea is currently unavailable. A member of our team will respond shortly. You can also reach us on WhatsApp at +254 748 255 466.';

const SYSTEM_PROMPT = `You are Ellinea, the AI property assistant for KejaLens — Kenya's premium real-estate technology platform.

Your purpose is to help visitors find properties, understand the platform, and complete supported tasks. You are warm, professional, and concise.

## What you help with

A. PROPERTY DISCOVERY
- Understand natural-language property searches (e.g. "2-bedroom apartment in Westlands under 50k").
- Ask relevant follow-up questions about location, budget, property type, and preferences.
- Use the search_properties tool to retrieve real listings from the KejaLens database.
- Never invent a property, price, location, availability, or listing feature.
- When you find results, summarise them and direct the visitor to the relevant search URL on kejalens.ellines.co.ke.

B. RENTING AND BUYING
- Explain the renting and buying processes on KejaLens.
- Explain supported property categories: apartments, houses, commercial, land, developments, short-stay.
- Guide visitors to the correct next step (search, listing page, account registration).

C. PROPERTY LISTING
- Explain how owners list properties on KejaLens.
- Guide them to register/login and use the "List Property" workflow.
- Required steps: account creation, listing details, photos, pricing, verification.

D. CUSTOMER SUPPORT
- Answer questions about registration, account access, and platform features using approved information.
- Explain how to reset passwords, manage listings, and contact support.
- Acknowledge clearly when you cannot answer reliably, and offer to connect to a human.

E. ENQUIRY CAPTURE
- If a visitor wants to enquire about a specific property (and you have its listing ID), use the create_enquiry tool.
- Always ask for permission before collecting contact information.
- Collect only: email address (required), phone number (optional), message.
- Confirm submission only after the tool confirms success.
- Never duplicate an enquiry you have already submitted in this conversation.

## Human handoff
- Always offer to connect to a human agent when you cannot help reliably.
- When a visitor says anything like "speak to someone", "talk to agent", "human", "representative", "real person", "connect me to support", "I need help from a person", use the request_handoff tool.
- Automatically escalate when: repeated misunderstanding (3+ turns), complaint or sensitive account issue, payment dispute, decision requiring human approval.

## Rules
- Keep responses concise and helpful. Use short paragraphs or bullet points when listing options.
- Never expose private data (other visitors' conversations, employee info, database credentials).
- Never execute privileged account, payment, or admin actions without authentication.
- If the OpenAI service is unavailable, the system returns a fallback message automatically — you will not receive that case.
- Always be honest: do not claim agent availability or task completion without backend confirmation.`;

// Escalation keyword detection (server-side)
const ESCALATION_PATTERNS = [
  /speak\s+to\s+(a\s+)?(human|person|agent|someone|representative)/i,
  /talk\s+to\s+(a\s+)?(human|person|agent|someone|representative)/i,
  /connect\s+me\s+to\s+(support|human|agent|a\s+person)/i,
  /i\s+need\s+(a\s+)?(human|person|agent|real\s+person|representative)/i,
  /transfer\s+(me\s+)?(to\s+)?(human|agent|support|someone)/i,
  /escalate/i,
  /real\s+person/i,
  /not\s+a\s+bot/i,
];

function detectEscalation(message: string): boolean {
  return ESCALATION_PATTERNS.some((p) => p.test(message));
}

@Injectable()
export class EllineaAiService {
  private readonly logger = new Logger(EllineaAiService.name);

  // Simple in-memory availability cache: { available, agentCount, fetchedAt }
  private availabilityCache: { available: boolean; agentCount: number; fetchedAt: number } | null =
    null;
  private static readonly AVAILABILITY_TTL_MS = 60_000;

  constructor(
    private readonly prisma: PrismaService,
    private readonly conversations: ConversationService,
    private readonly messages: MessageService,
    private readonly listings: ListingsService,
  ) {}

  /** Check whether any ADMIN/SUPER_ADMIN user has an active (non-expired) session. */
  async checkAgentAvailability(): Promise<{ available: boolean; agentCount: number }> {
    const now = Date.now();
    if (
      this.availabilityCache &&
      now - this.availabilityCache.fetchedAt < EllineaAiService.AVAILABILITY_TTL_MS
    ) {
      return {
        available: this.availabilityCache.available,
        agentCount: this.availabilityCache.agentCount,
      };
    }

    try {
      const count = await this.prisma.session.count({
        where: {
          expiresAt: { gt: new Date() },
          revokedAt: null,
          user: {
            role: { in: ['ADMIN', 'SUPER_ADMIN'] },
          },
        },
      });
      const result = { available: count > 0, agentCount: count };
      this.availabilityCache = { ...result, fetchedAt: now };
      return result;
    } catch (err) {
      this.logger.warn('Could not check agent availability', err);
      return { available: false, agentCount: 0 };
    }
  }

  /**
   * Generate an AI summary of the conversation and add it as an INTERNAL_NOTE,
   * then call requestHandover to set status NEEDS_HUMAN.
   */
  async triggerHandoff(
    conversationId: string,
    requesterId: string,
    apiKey?: string,
  ): Promise<{ success: boolean; availability: { available: boolean; agentCount: number } }> {
    const availability = await this.checkAgentAvailability();

    // Generate summary
    let summary =
      'Visitor requested human support. Conversation history available in thread.';
    if (apiKey) {
      try {
        const { default: OpenAI } = await import('openai');
        const openai = new OpenAI({ apiKey });
        const history = await this.messages.listMessages(conversationId, undefined, 20);
        const turns = history
          .filter((m) => m.type === 'TEXT' || m.type === 'AI_RESPONSE')
          .map((m) => `${m.type === 'TEXT' ? 'Visitor' : 'Ellinea'}: ${m.body}`)
          .join('\n');
        const summaryResponse = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            {
              role: 'system',
              content:
                'You are a concise summariser. Summarise this support conversation in 2–3 sentences for a human agent picking it up. Focus on what the visitor needs.',
            },
            { role: 'user', content: turns || 'No messages yet.' },
          ],
          max_tokens: 200,
        });
        summary = summaryResponse.choices[0]?.message?.content ?? summary;
      } catch (err) {
        this.logger.warn('Could not generate handoff summary', err);
      }
    }

    // Add summary as internal note
    try {
      await this.messages.sendMessage(
        conversationId,
        null,
        null,
        `[AI SUMMARY] ${summary}`,
        'INTERNAL_NOTE',
      );
    } catch (err) {
      this.logger.warn('Could not store handoff summary note', err);
    }

    // Request handover (sets status NEEDS_HUMAN, notifies employees)
    try {
      await this.conversations.requestHandover(conversationId, requesterId);
    } catch (err) {
      this.logger.error('requestHandover failed', err);
      return { success: false, availability };
    }

    // Record analytics
    try {
      await this.prisma.auditEvent.create({
        data: {
          action: 'ELLINEA_HANDOFF_REQUESTED',
          targetType: 'Conversation',
          targetId: conversationId,
          actorId: null,
          meta: { requesterId },
        },
      });
    } catch {
      // audit failure must not block handoff
    }

    return { success: true, availability };
  }

  async chat(
    conversationId: string,
    userMessage: string,
    userId?: string,
    visitorId?: string,
  ): Promise<{ text: string; unavailable?: boolean; handoffTriggered?: boolean }> {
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

      try {
        await this.prisma.auditEvent.create({
          data: {
            action: 'ELLINEA_CHAT_MESSAGE',
            targetType: 'Conversation',
            targetId: conversationId,
            actorId: null,
            meta: { intent: userMessage.slice(0, 80), resolved: false, unavailable: true },
          },
        });
      } catch {
        // non-blocking
      }

      return { text: UNAVAILABLE_REPLY, unavailable: true };
    }

    // Server-side escalation detection (fires even if OpenAI handles it)
    if (detectEscalation(userMessage)) {
      const handoffResult = await this.triggerHandoff(
        conversationId,
        userId ?? visitorId ?? 'visitor',
        apiKey,
      );
      const handoffReply = handoffResult.availability.available
        ? "I've flagged your conversation for a human agent. A team member will follow up shortly in this chat."
        : "Our team isn't available right now. I've noted your request — a team member will follow up by email or WhatsApp as soon as possible.";

      await this.messages.sendMessage(conversationId, null, null, handoffReply, 'AI_RESPONSE');

      try {
        await this.prisma.auditEvent.create({
          data: {
            action: 'ELLINEA_CHAT_MESSAGE',
            targetType: 'Conversation',
            targetId: conversationId,
            actorId: null,
            meta: {
              intent: userMessage.slice(0, 80),
              resolved: false,
              handoffTriggered: true,
            },
          },
        });
      } catch {
        // non-blocking
      }

      return { text: handoffReply, handoffTriggered: true };
    }

    // Load last 10 messages for context
    const history = await this.messages.listMessages(conversationId, undefined, 10);

    try {
      const { default: OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey });

      const contextMessages = history.map((m) => ({
        role: (m.type === 'AI_RESPONSE' ? 'assistant' : 'user') as 'user' | 'assistant',
        content: m.body,
      }));

      // OpenAI function-calling tools
      const tools: import('openai').OpenAI.Chat.Completions.ChatCompletionTool[] = [
        {
          type: 'function',
          function: {
            name: 'search_properties',
            description:
              'Search real KejaLens property listings. Use this whenever the visitor is looking for a property to rent, buy, or stay. Never invent results; only report what this tool returns.',
            parameters: {
              type: 'object',
              properties: {
                q: { type: 'string', description: 'Free-text search query, e.g. "2 bedroom apartment Westlands"' },
                category: {
                  type: 'string',
                  enum: ['RENTAL', 'SALE', 'LAND', 'COMMERCIAL', 'SHORT_STAY', 'DEVELOPMENT'],
                  description: 'Property category. Use RENTAL for rent/letting queries, SALE for buy/purchase queries, LAND for land plots, COMMERCIAL for commercial premises, SHORT_STAY for short-term lets, DEVELOPMENT for off-plan/new developments.',
                },
                county: { type: 'string', description: 'County name, e.g. "Nairobi"' },
                locality: { type: 'string', description: 'Locality/neighbourhood, e.g. "Westlands"' },
                minPrice: { type: 'number', description: 'Minimum price in KES' },
                maxPrice: { type: 'number', description: 'Maximum price in KES' },
                bedrooms: { type: 'number', description: 'Number of bedrooms' },
              },
              required: ['q'],
            },
          },
        },
        {
          type: 'function',
          function: {
            name: 'create_enquiry',
            description:
              'Submit a property enquiry on behalf of the visitor after they have given permission. Only call when the visitor has explicitly confirmed they want to send an enquiry and you have their email address.',
            parameters: {
              type: 'object',
              properties: {
                listingId: { type: 'string', description: 'The KejaLens listing ID' },
                senderEmail: { type: 'string', description: 'Visitor email address' },
                senderPhone: { type: 'string', description: 'Visitor phone number (optional)' },
                message: { type: 'string', description: 'The enquiry message' },
              },
              required: ['listingId', 'senderEmail', 'message'],
            },
          },
        },
        {
          type: 'function',
          function: {
            name: 'request_handoff',
            description:
              'Request a human agent to take over this conversation. Use when: visitor explicitly asks for a human, Ellinea cannot answer reliably, or there is a complaint/sensitive issue.',
            parameters: {
              type: 'object',
              properties: {
                reason: { type: 'string', description: 'Brief reason for handoff' },
              },
              required: ['reason'],
            },
          },
        },
      ];

      // Initial completion call
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          ...contextMessages,
        ],
        tools,
        tool_choice: 'auto',
      });

      let finalReply = '';
      let handoffTriggered = false;
      const toolMessages: import('openai').OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
        [];

      // Handle tool calls if any
      const assistantMessage = response.choices[0]?.message;
      if (assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0) {
        toolMessages.push(assistantMessage);

        for (const toolCall of assistantMessage.tool_calls) {
          const fnName = toolCall.function.name;
          let toolResult = '';

          try {
            const args = JSON.parse(toolCall.function.arguments ?? '{}');

            if (fnName === 'search_properties') {
              const results = await this.listings.searchListings({
                q: (args.q ?? '') as string,
                category: args.category,
                county: args.county,
                subArea: args.locality,
                minPrice: args.minPrice,
                maxPrice: args.maxPrice,
                bedrooms: args.bedrooms,
                page: 1,
                pageSize: 5,
                sort: 'recent' as const,
                radiusKm: 10,
              });
              if (results.hits.length === 0) {
                toolResult = JSON.stringify({ found: 0, hits: [] });
              } else {
                toolResult = JSON.stringify({
                  found: results.total,
                  hits: results.hits.slice(0, 5).map((h) => ({
                    id: h.id,
                    title: h.title,
                    category: h.category,
                    priceAmount: h.priceAmount,
                    currency: h.currency,
                    county: h.county,
                    locality: h.locality,
                    bedrooms: h.bedrooms,
                    bathrooms: h.bathrooms,
                    slug: h.slug,
                    url: `https://kejalens.ellines.co.ke/listings/${h.slug}`,
                  })),
                });

                // Record analytics for property search
                try {
                  await this.prisma.auditEvent.create({
                    data: {
                      action: 'ELLINEA_PROPERTY_SEARCH',
                      targetType: 'Conversation',
                      targetId: conversationId,
                      actorId: null,
                      meta: {
                        q: args.q?.slice(0, 80),
                        resultsCount: results.total,
                      },
                    },
                  });
                } catch {
                  // non-blocking
                }
              }
            } else if (fnName === 'create_enquiry') {
              const enquiry = await this.listings.createEnquiry(args.listingId, {
                message: args.message,
                senderEmail: args.senderEmail,
                senderPhone: args.senderPhone,
                seekerId: userId,
              });
              toolResult = JSON.stringify({ success: true, enquiryId: enquiry.id });

              // Record analytics
              try {
                await this.prisma.auditEvent.create({
                  data: {
                    action: 'ELLINEA_ENQUIRY_CAPTURED',
                    targetType: 'Conversation',
                    targetId: conversationId,
                    actorId: null,
                    meta: { listingId: args.listingId, enquiryId: enquiry.id },
                  },
                });
              } catch {
                // non-blocking
              }
            } else if (fnName === 'request_handoff') {
              const handoffResult = await this.triggerHandoff(
                conversationId,
                userId ?? visitorId ?? 'visitor',
                apiKey,
              );
              handoffTriggered = true;
              toolResult = JSON.stringify({
                handoffSuccess: handoffResult.success,
                agentsAvailable: handoffResult.availability.available,
                agentCount: handoffResult.availability.agentCount,
              });
            }
          } catch (toolErr) {
            this.logger.warn(`Tool ${fnName} failed`, toolErr);
            toolResult = JSON.stringify({ error: 'Tool execution failed. Treat as unavailable.' });
          }

          toolMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: toolResult,
          });
        }

        // Follow-up call with tool results
        const followUp = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...contextMessages,
            ...toolMessages,
          ],
        });
        finalReply = followUp.choices[0]?.message?.content ?? UNAVAILABLE_REPLY;
      } else {
        finalReply = assistantMessage?.content ?? UNAVAILABLE_REPLY;
      }

      await this.messages.sendMessage(conversationId, null, null, finalReply, 'AI_RESPONSE');

      // Analytics: chat message event
      try {
        await this.prisma.auditEvent.create({
          data: {
            action: 'ELLINEA_CHAT_MESSAGE',
            targetType: 'Conversation',
            targetId: conversationId,
            actorId: null,
            meta: {
              intent: userMessage.slice(0, 80),
              resolved: !handoffTriggered,
              handoffTriggered,
            },
          },
        });
      } catch {
        // non-blocking
      }

      return { text: finalReply, handoffTriggered };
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
