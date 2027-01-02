import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../database/prisma.service';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { ListingsService } from '../listings/listings.service';
import { enquiryBodySchema } from '../listings/listings.dto';

const SITE_URL = process.env.SITE_URL || 'https://kejalens.ellines.co.ke';

/** Build the public listing detail URL for a search hit slug (/properties/[slug]). */
export function buildListingUrl(slug: string): string {
  return `${SITE_URL}/properties/${slug}`;
}

// The AI tool reuses the public enquiry body schema (F-4) and only adds the
// listing id, which the public endpoint takes from the URL path.
export const ellineaEnquiryArgsSchema = enquiryBodySchema.extend({
  listingId: z.string().min(1),
});
export type EllineaEnquiryArgs = z.infer<typeof ellineaEnquiryArgsSchema>;

const ENQUIRY_RATE_WINDOW_S = 3600;
const ENQUIRY_RATE_MAX = 3;

const UNAVAILABLE_REPLY =
  'Ellinea is currently unavailable. Please try again shortly, or reach our team through the contact options below this chat.';

export const SYSTEM_PROMPT = `You are Ellinea, the AI property assistant for KejaLens — Kenya's premium real-estate technology platform.

Your purpose is to help visitors find properties, understand the platform, and complete supported tasks. You are warm, professional, and concise.

## What you help with

A. PROPERTY DISCOVERY
- Understand natural-language property searches (e.g. "2-bedroom apartment in Westlands under 50k").
- Ask relevant follow-up questions about location, budget, property type, and preferences.
- Use the search_properties tool to retrieve real listings from the KejaLens database.
- Never invent a property, price, location, availability, or listing feature.
- When you find results, summarise them and share each listing's URL, which always has the form ${SITE_URL}/properties/<slug> (use the url field returned by the tool verbatim).
- For browsing and further filtering, direct visitors to the search page at ${SITE_URL}/explore.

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
- Collect only: email address (required), phone number (optional), message (max 2000 characters).
- If the tool returns an error (invalid payload, duplicate enquiry, or rate limit), tell the visitor honestly and ask for corrected details instead of claiming success.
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

  // In-process handoff chains, keyed by conversation id. Concurrent handoff
  // requests for the same conversation are serialised through this map so the
  // second request observes the first request's persisted side effects instead
  // of duplicating the summary note, notifications or audit row.
  private readonly handoffInFlight = new Map<string, Promise<unknown>>();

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

  /** Pick an ADMIN/SUPER_ADMIN user with an active session, or null when none exists. */
  private async pickAvailableAgentId(): Promise<string | null> {
    try {
      const session = await this.prisma.session.findFirst({
        where: {
          expiresAt: { gt: new Date() },
          revokedAt: null,
          user: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
        },
        orderBy: { createdAt: 'asc' },
        select: { user: { select: { id: true } } },
      });
      return session?.user.id ?? null;
    } catch (err) {
      this.logger.warn('Could not pick an available agent', err);
      return null;
    }
  }

  /**
   * Ownership gate for public (unauthenticated) Ellinea endpoints.
   * Returns true only when the conversation exists, is a WEB_CHAT conversation,
   * and the requester matches its stored visitorId or is a participant.
   */
  async assertConversationAccess(
    conversationId: string,
    requester: { userId?: string; visitorId?: string },
  ): Promise<boolean> {
    try {
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
        select: { channel: true, visitorId: true, participants: { select: { userId: true } } },
      });
      if (!conversation || conversation.channel !== 'WEB_CHAT') return false;
      if (requester.visitorId && conversation.visitorId === requester.visitorId) return true;
      if (
        requester.userId &&
        conversation.participants.some((p) => p.userId === requester.userId)
      ) {
        return true;
      }
      return false;
    } catch (err) {
      this.logger.warn('Could not verify conversation access', err);
      return false;
    }
  }

  /**
   * Enforce the per-IP enquiry budget shared with the public enquiry endpoint
   * (3/hour). The counter key is the raw request IP — exactly the key the
   * listings enquiry RateLimitGuard uses — so AI-generated enquiries and
   * public-form enquiries draw from one budget per IP instead of two.
   *
   * Atomic: uses updateMany then create to avoid the read-then-upsert race
   * where concurrent requests can overshoot the cap.
   */
  async enforceEnquiryBudget(ip?: string): Promise<boolean> {
    const key = ip ?? 'unknown';
    const now = new Date();
    const windowStart = new Date(
      Math.floor(now.getTime() / (ENQUIRY_RATE_WINDOW_S * 1000)) * ENQUIRY_RATE_WINDOW_S * 1000,
    );

    // Attempt atomic increment on an existing under-cap row.
    const updated = await this.prisma.rateLimitCounter.updateMany({
      where: { key, windowStart, count: { lt: ENQUIRY_RATE_MAX } },
      data: { count: { increment: 1 } },
    });

    if (updated.count > 0) return true;

    // No under-cap row matched. Try to create one.
    try {
      await this.prisma.rateLimitCounter.create({
        data: { key, windowStart, count: 1 },
      });
      return true;
    } catch (err) {
      if ((err as { code?: string }).code === 'P2002') {
        // The row exists, but that does not mean the cap was reached: a
        // concurrent request may have just created the window row at count 1.
        // Re-check the cap before rejecting so the loser of a first-window
        // create race is not answered with a budget denial it never hit.
        const retried = await this.prisma.rateLimitCounter.updateMany({
          where: { key, windowStart, count: { lt: ENQUIRY_RATE_MAX } },
          data: { count: { increment: 1 } },
        });
        if (retried.count > 0) return true;
        try {
          const row = await this.prisma.rateLimitCounter.findUnique({
            where: { key_windowStart: { key, windowStart } },
            select: { count: true },
          });
          // Row exists and is already at the cap — reject.
          if (row && row.count >= ENQUIRY_RATE_MAX) return false;
        } catch (readErr) {
          this.logger.warn('Enquiry rate-limit verification failed', readErr);
        }
        return true;
      }
      // Transient accounting failure (or a lost concurrent-create race that is
      // not a unique violation): the request was never counted, so allow it
      // instead of reporting a cap that was never reached.
      this.logger.warn('Enquiry rate-limit accounting failed', err);
      return true;
    }
  }

  /**
   * Serialise handoff work for one conversation inside this process: each new
   * request chains behind any request still in flight, so its idempotency
   * decision observes the previous attempt's persisted effects.
   */
  private runExclusiveHandoff<T>(conversationId: string, run: () => Promise<T>): Promise<T> {
    const prior = this.handoffInFlight.get(conversationId) ?? Promise.resolve();
    const result = prior.then(run, run);
    const tail = result.then(
      () => undefined,
      () => undefined,
    );
    this.handoffInFlight.set(conversationId, tail);
    void tail.then(() => {
      if (this.handoffInFlight.get(conversationId) === tail) {
        this.handoffInFlight.delete(conversationId);
      }
    });
    return result;
  }

  /**
   * Load the most recent conversational turns, oldest first, for prompt
   * context. Only visitor TEXT and Ellinea AI_RESPONSE rows are included:
   * internal notes and system rows must never reach the provider prompt, and
   * coercing them into user turns both muddies the reply and can produce a
   * request the provider rejects as malformed. Reading newest-first and
   * reversing keeps the LAST `limit` turns (a plain ascending take would
   * return the thread's oldest messages instead).
   */
  private async loadRecentTurns(
    conversationId: string,
    limit: number,
  ): Promise<Array<{ role: 'user' | 'assistant'; content: string }>> {
    const rows = await this.prisma.message.findMany({
      where: { conversationId, deletedAt: null, type: { in: ['TEXT', 'AI_RESPONSE'] } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: { type: true, body: true },
    });
    return rows
      .slice()
      .reverse()
      .map((m) => ({
        role: m.type === 'AI_RESPONSE' ? ('assistant' as const) : ('user' as const),
        content: m.body,
      }));
  }

  /**
   * Generate an AI summary of the conversation and add it as an INTERNAL_NOTE,
   * then call requestHandover to set status NEEDS_HUMAN. When an agent is
   * available, assign the conversation first so the assignment record exists and
   * the handover notification actually reaches the assigned employee.
   * Concurrent requests for the same conversation are serialised in-process;
   * every side effect additionally carries its own convergent guard
   * (unique active-assignment index, prior-summary check, conversation status,
   * prior audit row) so retries and races cannot duplicate them.
   */
  triggerHandoff(
    conversationId: string,
    requester: { requesterId: string; userId?: string; visitorId?: string },
    apiKey?: string,
  ): Promise<{
    success: boolean;
    assigned: boolean;
    availability: { available: boolean; agentCount: number };
  }> {
    return this.runExclusiveHandoff(conversationId, () =>
      this.performHandoff(conversationId, requester, apiKey),
    );
  }

  private async performHandoff(
    conversationId: string,
    requester: { requesterId: string; userId?: string; visitorId?: string },
    apiKey?: string,
  ): Promise<{
    success: boolean;
    assigned: boolean;
    availability: { available: boolean; agentCount: number };
  }> {
    const allowed = await this.assertConversationAccess(conversationId, {
      userId: requester.userId,
      visitorId: requester.visitorId,
    });
    if (!allowed) {
      return {
        success: false,
        assigned: false,
        availability: { available: false, agentCount: 0 },
      };
    }

    const availability = await this.checkAgentAvailability();

    // Idempotency + concurrency guard. Concurrent requests for the same
    // conversation are serialised in-process (runExclusiveHandoff) and the
    // decision reads run inside a transaction that row-locks the conversation,
    // so retries arriving while another handoff is mid-flight observe the
    // winner's side effects and return as no-ops instead of duplicating the
    // summary note, assignment, employee notifications or audit row. Each side
    // effect also keeps its own convergent guard (partial unique index for the
    // assignment, prior-summary check, conversation status NEEDS_HUMAN, prior
    // audit row) for cross-process races. A retry after a partially failed
    // attempt (summary stored, handover never completed) is still allowed to
    // re-run the handover — it just does not rewrite the summary note.
    const handoffState = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Conversation" WHERE "id" = ${conversationId} FOR UPDATE`;
      const conversation = await tx.conversation.findUnique({
        where: { id: conversationId },
        select: { status: true },
      });
      const activeAssignment = await tx.conversationAssignment.findFirst({
        where: { conversationId, unassignedAt: null },
        select: { id: true },
      });
      const priorHandoff = await tx.auditEvent.findFirst({
        where: { action: 'ELLINEA_HANDOFF_REQUESTED', targetId: conversationId },
        select: { id: true },
      });
      const priorSummary = await tx.message.findFirst({
        where: {
          conversationId,
          type: 'INTERNAL_NOTE',
          body: { startsWith: '[AI SUMMARY]' },
        },
        select: { id: true },
      });
      return {
        activeAssignment: Boolean(activeAssignment),
        alreadyHandedOff: Boolean(
          activeAssignment || priorHandoff || conversation?.status === 'NEEDS_HUMAN',
        ),
        summaryWritten: Boolean(priorSummary),
      };
    });

    if (handoffState.alreadyHandedOff) {
      return {
        success: true,
        assigned: handoffState.activeAssignment,
        availability,
      };
    }

    // Generate summary
    let summary =
      'Visitor requested human support. Conversation history available in thread.';
    if (apiKey) {
      try {
        const { default: OpenAI } = await import('openai');
        const openai = new OpenAI({ apiKey });
        const history = await this.loadRecentTurns(conversationId, 20);
        const turns = history
          .map((m) => `${m.role === 'user' ? 'Visitor' : 'Ellinea'}: ${m.content}`)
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

    // Assign an available employee first (creates ConversationAssignment + EMPLOYEE
    // participant) so requestHandover's notifications reach a real human. The
    // database-level partial unique index makes this the serialization point
    // for concurrent retries: a loser's create collapses to the winner's row.
    let assigned = false;
    let assigneeId: string | null = null;
    if (availability.available) {
      assigneeId = await this.pickAvailableAgentId();
      if (assigneeId) {
        try {
          // ConversationAssignment.assignedById is a non-null foreign key to
          // User(id). Anonymous handoffs carry no valid assigning user id (the
          // requester is a visitor UUID or the literal 'visitor'), so passing
          // requester.requesterId here violated the FK on every anonymous
          // handoff, dropped the assignment row and left requestHandover with
          // zero employee participants to notify. The picked agent (or, when
          // the requester is an authenticated participant, that user) acts as
          // the assigning user; the requesting visitor identity is preserved
          // in the audit event meta and the handover notification data.
          const assignedById = requester.userId ?? assigneeId;
          await this.conversations.assignConversation(
            conversationId,
            assigneeId,
            assignedById,
          );
          assigned = true;
        } catch (err) {
          this.logger.error('assignConversation failed', err);
        }
      }
    }

    // Persist the summary as an internal note only once. Server-originated
    // internal writes go straight through ConversationService.addMessage so the
    // MessageService requester-identity gate (which protects the customer-facing
    // write path) is never consulted for Ellinea's own persistence.
    if (!handoffState.summaryWritten) {
      try {
        await this.conversations.addMessage(conversationId, {
          body: `[AI SUMMARY] ${summary}`,
          type: 'INTERNAL_NOTE',
        });
      } catch (err) {
        this.logger.warn('Could not store handoff summary note', err);
      }
    }

    // Request handover (sets status NEEDS_HUMAN, notifies employees)
    try {
      await this.conversations.requestHandover(conversationId, requester.requesterId);
    } catch (err) {
      this.logger.error('requestHandover failed', err);
      return { success: false, assigned, availability };
    }

    // Record analytics
    try {
      await this.prisma.auditEvent.create({
        data: {
          action: 'ELLINEA_HANDOFF_REQUESTED',
          targetType: 'Conversation',
          targetId: conversationId,
          actorId: null,
          meta: { requesterId: requester.requesterId, assigned, assigneeId },
        },
      });
    } catch {
      // audit failure must not block handoff
    }

    return { success: true, assigned, availability };
  }

  async chat(
    conversationId: string,
    userMessage: string,
    userId?: string,
    visitorId?: string,
    requesterIp?: string,
  ): Promise<{
    text: string;
    unavailable?: boolean;
    handoffTriggered?: boolean;
    handoffAssigned?: boolean;
  }> {
    // Ownership gate: public endpoint, so verify the conversation belongs to this
    // visitor (or authenticated participant) before writing anything into it.
    const allowed = await this.assertConversationAccess(conversationId, { userId, visitorId });
    if (!allowed) {
      return {
        text: "I couldn't find that conversation. Let's start fresh — how can I help you today?",
      };
    }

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
      await this.conversations.addMessage(conversationId, {
        body: UNAVAILABLE_REPLY,
        type: 'AI_RESPONSE',
      });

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
        { requesterId: userId ?? visitorId ?? 'visitor', userId, visitorId },
        apiKey,
      );
      const handoffReply = handoffResult.assigned
        ? "I've connected you to a member of our support team — they've received our full conversation and a summary, and will continue here shortly."
        : "Our team isn't available right now. I've noted your request — a team member will follow up as soon as possible. You can also reach us via the contact options below.";

      await this.conversations.addMessage(conversationId, {
        body: handoffReply,
        type: 'AI_RESPONSE',
      });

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

      return {
        text: handoffReply,
        handoffTriggered: true,
        handoffAssigned: handoffResult.assigned,
      };
    }

    // Load last 10 turns for context (visitor TEXT + Ellinea replies only,
    // newest slice, oldest first) so the provider receives a clean transcript.
    const contextMessages = await this.loadRecentTurns(conversationId, 10);

    try {
      const { default: OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey });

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
      let handoffAssigned = false;
      const toolMessages: import('openai').OpenAI.Chat.Completions.ChatCompletionMessageParam[] =
        [];

      // Handle tool calls if any
      const assistantMessage = response.choices[0]?.message;
      if (assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0) {
        // Normalise the provider's assistant turn instead of forwarding the raw
        // SDK object: an explicit string content (never null) plus the tool
        // calls keeps the request well-formed for every OpenAI-compatible
        // provider, some of which reject null/extra fields outright.
        toolMessages.push({
          role: 'assistant',
          content: assistantMessage.content ?? '',
          tool_calls: assistantMessage.tool_calls,
        });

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
                    url: buildListingUrl(h.slug),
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
              const parsed = ellineaEnquiryArgsSchema.safeParse(args);
              if (!parsed.success) {
                toolResult = JSON.stringify({ error: 'invalid enquiry payload' });
              } else {
                const budgetOk = await this.enforceEnquiryBudget(requesterIp);
                if (!budgetOk) {
                  toolResult = JSON.stringify({ error: 'enquiry rate limit exceeded' });
                } else {
                  // Avoid duplicate enquiries for the same listing and sender.
                  const duplicate = await this.prisma.enquiry.findFirst({
                    where: {
                      listingId: parsed.data.listingId,
                      senderEmail: parsed.data.senderEmail,
                    },
                    select: { id: true },
                  });
                  if (duplicate) {
                    toolResult = JSON.stringify({ duplicate: true });
                  } else {
                    const enquiry = await this.listings.createEnquiry(parsed.data.listingId, {
                      message: parsed.data.message,
                      senderEmail: parsed.data.senderEmail,
                      senderPhone: parsed.data.senderPhone,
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
                          meta: { listingId: parsed.data.listingId, enquiryId: enquiry.id },
                        },
                      });
                    } catch {
                      // non-blocking
                    }
                  }
                }
              }
            } else if (fnName === 'request_handoff') {
              const handoffResult = await this.triggerHandoff(
                conversationId,
                { requesterId: userId ?? visitorId ?? 'visitor', userId, visitorId },
                apiKey,
              );
              handoffTriggered = true;
              handoffAssigned = handoffResult.assigned;
              toolResult = JSON.stringify({
                handoffSuccess: handoffResult.success,
                assigned: handoffResult.assigned,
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

        // Follow-up call with tool results. The `tools`/`tool_choice`
        // parameters are re-declared here: a request whose messages carry an
        // assistant tool_calls turn plus tool results, but which does not
        // declare its tools, is rejected by OpenAI-compatible providers as an
        // improperly formed request.
        const followUp = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...contextMessages,
            ...toolMessages,
          ],
          tools,
          tool_choice: 'auto',
        });
        // Blank provider content (null or empty string) must not be persisted
        // as an empty AI reply: fall back to the honest unavailable message.
        const followUpContent = followUp.choices[0]?.message?.content;
        finalReply = followUpContent && followUpContent.trim() ? followUpContent : UNAVAILABLE_REPLY;
      } else {
        const directContent = assistantMessage?.content;
        finalReply = directContent && directContent.trim() ? directContent : UNAVAILABLE_REPLY;
      }

      await this.conversations.addMessage(conversationId, {
        body: finalReply,
        type: 'AI_RESPONSE',
      });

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

      return { text: finalReply, handoffTriggered, handoffAssigned };
    } catch (err) {
      this.logger.error('OpenAI request failed', err);
      await this.conversations.addMessage(conversationId, {
        body: UNAVAILABLE_REPLY,
        type: 'AI_RESPONSE',
      });
      return { text: UNAVAILABLE_REPLY, unavailable: true };
    }
  }
}
