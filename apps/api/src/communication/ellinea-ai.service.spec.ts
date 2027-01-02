import {
  EllineaAiService,
  SYSTEM_PROMPT,
  buildListingUrl,
  ellineaEnquiryArgsSchema,
} from './ellinea-ai.service';
import { MessageService } from './message.service';
import { ConversationService } from './conversation.service';

// Mocked OpenAI SDK. EllineaAiService imports `openai` dynamically inside
// chat()/performHandoff(), so this module factory intercepts every provider
// request and routes it to one shared create mock the specs can assert on.
const mockOpenAiCreate = jest.fn();
jest.mock('openai', () => ({
  __esModule: true,
  default: class MockOpenAI {
    public readonly chat: { completions: { create: typeof mockOpenAiCreate } };
    constructor() {
      this.chat = { completions: { create: mockOpenAiCreate } };
    }
  },
}));

const conversationRow = {
  channel: 'WEB_CHAT',
  visitorId: 'visitor-1',
  participants: [{ userId: null }],
};

const prismaMock = {
  session: {
    count: jest.fn().mockResolvedValue(0),
    findFirst: jest.fn().mockResolvedValue(null),
  },
  conversation: {
    findUnique: jest.fn().mockResolvedValue(conversationRow),
    update: jest.fn().mockResolvedValue({}),
  },
  conversationAssignment: {
    findFirst: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({ id: 'assign-new' }),
  },
  conversationParticipant: {
    findUnique: jest.fn().mockResolvedValue(null),
    findMany: jest.fn().mockResolvedValue([{ userId: 'agent-1' }]),
    create: jest.fn().mockResolvedValue({}),
    updateMany: jest.fn().mockResolvedValue({ count: 0 }),
  },
  message: {
    findFirst: jest.fn().mockResolvedValue(null),
    findMany: jest.fn().mockResolvedValue([]),
    create: jest.fn().mockResolvedValue({ id: 'msg-new' }),
  },
  enquiry: {
    findFirst: jest.fn().mockResolvedValue(null),
  },
  rateLimitCounter: {
    findUnique: jest.fn().mockResolvedValue(null),
    upsert: jest.fn().mockResolvedValue({}),
    updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    create: jest.fn().mockResolvedValue({}),
  },
  auditEvent: {
    create: jest.fn().mockResolvedValue({}),
    findFirst: jest.fn().mockResolvedValue(null),
  },
  $transaction: jest.fn(),
};

const conversationsMock = {
  addMessage: jest.fn().mockResolvedValue({}),
  requestHandover: jest.fn().mockResolvedValue(undefined),
  assignConversation: jest.fn().mockResolvedValue({}),
};

const notificationsMock = {
  dispatch: jest.fn().mockResolvedValue({}),
};

const messagesMock = {
  sendMessage: jest.fn(),
  listMessages: jest.fn(),
};

const listingsMock = {
  searchListings: jest.fn(),
  createEnquiry: jest.fn(),
};

function makeService(
  messages: unknown = messagesMock,
  conversations: unknown = conversationsMock,
) {
  return new EllineaAiService(
    prismaMock as never,
    conversations as never,
    messages as never,
    listingsMock as never,
  );
}

/**
 * Mock the serialized handoff decision transaction. `state` models what the
 * row-locked reads inside the transaction observe: an already-active
 * assignment, a conversation already in NEEDS_HUMAN, a previously written
 * [AI SUMMARY] note, a prior handoff audit row, or none of these.
 */
// The most recent transaction delegate built by mockHandoffState, so wiring
// specs can assert on writes issued inside the row-locked transaction (the
// ConversationAssignment create, for example).
let lastHandoffTx: {
  conversationAssignment: { create: jest.Mock; findFirst: jest.Mock };
  conversation: { findUnique: jest.Mock };
  auditEvent: { findFirst: jest.Mock };
  message: { findFirst: jest.Mock };
} | null = null;

function mockHandoffState(state: {
  activeAssignment?: boolean;
  priorHandoff?: boolean;
  summaryWritten?: boolean;
  needsHuman?: boolean;
}) {
  prismaMock.$transaction.mockImplementation(
    async (fn: (tx: unknown) => Promise<unknown>) => {
      const tx = {
        $queryRaw: jest.fn().mockResolvedValue([]),
        conversation: {
          findUnique: jest.fn().mockResolvedValue(
            state.needsHuman ? { status: 'NEEDS_HUMAN' } : { status: 'OPEN' },
          ),
        },
        conversationAssignment: {
          findFirst: jest.fn().mockResolvedValue(state.activeAssignment ? { id: 'assign-1' } : null),
          create: jest.fn().mockResolvedValue({ id: 'assign-new' }),
        },
        auditEvent: {
          findFirst: jest.fn().mockResolvedValue(state.priorHandoff ? { id: 'audit-1' } : null),
        },
        message: {
          findFirst: jest.fn().mockResolvedValue(state.summaryWritten ? { id: 'msg-note' } : null),
        },
      } as never;
      lastHandoffTx = tx as unknown as typeof lastHandoffTx;
      return fn(tx);
    },
  );
}

describe('EllineaAiService', () => {
  let service: EllineaAiService;

  beforeEach(() => {
    service = makeService();
    jest.clearAllMocks();
    delete process.env.OPENAI_API_KEY;
    // Default: ownership check passes for visitor-1
    prismaMock.conversation.findUnique.mockResolvedValue(conversationRow);
    // Default: serialized handoff decision sees a fresh conversation
    mockHandoffState({});
  });

  describe('chat', () => {
    it('returns unavailable response when OPENAI_API_KEY is not set', async () => {
      conversationsMock.addMessage.mockResolvedValue({});

      const result = await service.chat('convo-1', 'What properties do you have?', undefined, 'visitor-1');

      expect(result.unavailable).toBe(true);
      expect(result.text).toContain('Ellinea is currently unavailable');
    });

    it('stores user message via MessageService and the AI response via the server write path', async () => {
      conversationsMock.addMessage.mockResolvedValue({});

      await service.chat('convo-1', 'Hello Ellinea', 'user-1', 'visitor-1');

      // Visitor message (TEXT) goes through MessageService.sendMessage
      expect(messagesMock.sendMessage).toHaveBeenCalledTimes(1);
      expect(messagesMock.sendMessage).toHaveBeenCalledWith(
        'convo-1',
        'user-1',
        'visitor-1',
        'Hello Ellinea',
        'TEXT',
      );
      // Server-originated AI reply persists through ConversationService.addMessage
      // with no requester identity, so it never consults the internal-type gate.
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: expect.stringContaining('Ellinea is currently unavailable'),
          type: 'AI_RESPONSE',
        }),
      );
    });

    it('records an audit event after a successful (unavailable) chat turn', async () => {
      conversationsMock.addMessage.mockResolvedValue({});

      await service.chat('convo-1', 'Hello', undefined, 'visitor-1');

      // Audit event should be created with ELLINEA_CHAT_MESSAGE action
      expect(prismaMock.auditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'ELLINEA_CHAT_MESSAGE',
            targetType: 'Conversation',
            targetId: 'convo-1',
          }),
        }),
      );
    });

    it('writes nothing into a conversation the requester does not own', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue(null);

      const result = await service.chat('convo-1', 'Hello', undefined, 'visitor-1');

      expect(result.handoffTriggered).toBeUndefined();
      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
      expect(result.text).toContain("couldn't find that conversation");
    });

    it('rejects a non-WEB_CHAT conversation even when the visitor id matches', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        channel: 'PROPERTY_ENQUIRY',
        visitorId: 'visitor-1',
        participants: [],
      });

      await service.chat('convo-1', 'Hello', undefined, 'visitor-1');

      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
    });

    it('permits a valid authenticated participant listed in conversation.participants', async () => {
      conversationsMock.addMessage.mockResolvedValue({});
      prismaMock.conversation.findUnique.mockResolvedValue({
        channel: 'WEB_CHAT',
        visitorId: 'visitor-1',
        participants: [{ userId: 'user-1' }],
      });

      await service.chat('convo-1', 'Hello', 'user-1', undefined);

      expect(messagesMock.sendMessage).toHaveBeenCalled();
    });

    it('denies a cross-user request from an authenticated user who is not a participant', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        channel: 'WEB_CHAT',
        visitorId: 'visitor-1',
        participants: [{ userId: 'user-owner' }],
      });

      const result = await service.chat('convo-1', 'Hello', 'user-attacker', undefined);

      expect(result.text).toContain("couldn't find that conversation");
      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
    });

    it('keeps anonymous visitors isolated from other visitors conversations', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        channel: 'WEB_CHAT',
        visitorId: 'visitor-owner',
        participants: [{ userId: null }],
      });

      const result = await service.chat('convo-1', 'Hello', undefined, 'visitor-intruder');

      expect(result.text).toContain("couldn't find that conversation");
      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
    });
  });

  describe('wiring with the real MessageService', () => {
    it('persists visitor TEXT and server AI_RESPONSE writes through the real MessageService without ForbiddenException', async () => {
      // Regression wiring test: the service-level internal-type gate in
      // MessageService.sendMessage must not reject Ellinea's own server-
      // originated writes. This spec constructs the real MessageService (only
      // prisma is mocked) so the seam mocks previously hid is exercised.
      const realMessages = new MessageService(prismaMock as never, conversationsMock as never);
      const wired = makeService(realMessages);
      prismaMock.conversation.findUnique.mockResolvedValue(conversationRow);
      conversationsMock.addMessage.mockResolvedValue({ id: 'msg-1' });

      const result = await wired.chat('convo-1', 'Hello Ellinea', undefined, 'visitor-1');

      expect(result.unavailable).toBe(true);
      // Visitor TEXT write survives the real MessageService path
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          senderVisitorId: 'visitor-1',
          body: 'Hello Ellinea',
          type: 'TEXT',
        }),
      );
      // Server AI_RESPONSE write persists with no requester identity and no throw
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({ type: 'AI_RESPONSE' }),
      );
    });
  });

  describe('wiring with the real ConversationService (handoff chain)', () => {
    it('persists an anonymous handoff with a valid assignedById user id, an EMPLOYEE participant, one summary note and an employee notification', async () => {
      // Regression wiring test for the FK seam: ConversationAssignment.assignedById
      // is a non-null FK to User(id). Passing the anonymous requester identity
      // there fails the assignment insert, skips the assignee's EMPLOYEE
      // participant row and leaves requestHandover notifying nobody — a failure
      // every ConversationService-mocking spec is blind to. This spec runs the
      // handoff through the real ConversationService (only prisma and
      // notifications are mocked) so the write shapes are exercised for real.
      const realConversations = new ConversationService(
        prismaMock as never,
        notificationsMock as never,
      );
      const wired = makeService(messagesMock, realConversations);

      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });
      prismaMock.conversation.findUnique.mockResolvedValue(conversationRow);
      mockHandoffState({});
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(null);
      prismaMock.message.create.mockResolvedValue({ id: 'msg-summary' });
      prismaMock.conversationParticipant.findUnique.mockResolvedValue(null);
      prismaMock.conversationParticipant.findMany.mockResolvedValue([{ userId: 'agent-1' }]);

      const result = await wired.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(result.success).toBe(true);
      expect(result.assigned).toBe(true);
      // Assignment row is created with a real User id in both FK columns.
      expect(lastHandoffTx?.conversationAssignment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            conversationId: 'convo-1',
            assignedToId: 'agent-1',
            assignedById: 'agent-1',
          },
        }),
      );
      // The assignee becomes an EMPLOYEE participant so handover notifications reach a human.
      expect(prismaMock.conversationParticipant.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { conversationId: 'convo-1', userId: 'agent-1', role: 'EMPLOYEE' },
        }),
      );
      // Summary persists exactly once as an internal note.
      expect(prismaMock.message.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            conversationId: 'convo-1',
            type: 'INTERNAL_NOTE',
            body: expect.stringContaining('[AI SUMMARY]'),
          }),
        }),
      );
      // Status flip and employee notification both happen.
      expect(prismaMock.conversation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'convo-1' },
          data: { status: 'NEEDS_HUMAN' },
        }),
      );
      expect(notificationsMock.dispatch).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'agent-1', event: 'NEW_MESSAGE' }),
      );
      // The requesting visitor identity is preserved in audit metadata, not in an FK column.
      expect(prismaMock.auditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'ELLINEA_HANDOFF_REQUESTED',
            meta: expect.objectContaining({
              requesterId: 'visitor-1',
              assigned: true,
              assigneeId: 'agent-1',
            }),
          }),
        }),
      );
    });

    it('uses the authenticated requester as assignedById when the handoff comes from a participant', async () => {
      const realConversations = new ConversationService(
        prismaMock as never,
        notificationsMock as never,
      );
      const wired = makeService(messagesMock, realConversations);

      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });
      prismaMock.conversation.findUnique.mockResolvedValue({
        channel: 'WEB_CHAT',
        visitorId: 'visitor-1',
        participants: [{ userId: 'user-1' }],
      });
      mockHandoffState({});
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(null);
      prismaMock.conversationParticipant.findUnique.mockResolvedValue(null);
      prismaMock.conversationParticipant.findMany.mockResolvedValue([{ userId: 'agent-1' }]);

      const result = await wired.triggerHandoff('convo-1', {
        requesterId: 'user-1',
        userId: 'user-1',
      });

      expect(result.assigned).toBe(true);
      expect(lastHandoffTx?.conversationAssignment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ assignedById: 'user-1' }),
        }),
      );
    });
  });

  describe('checkAgentAvailability', () => {
    it('returns available: false when no active admin sessions', async () => {
      prismaMock.session.count.mockResolvedValue(0);
      const result = await service.checkAgentAvailability();
      expect(result.available).toBe(false);
      expect(result.agentCount).toBe(0);
    });

    it('returns available: true when at least one active admin session exists', async () => {
      prismaMock.session.count.mockResolvedValue(2);
      // Clear cache by creating a fresh service
      const freshService = makeService();
      const result = await freshService.checkAgentAvailability();
      expect(result.available).toBe(true);
      expect(result.agentCount).toBe(2);
    });
  });

  describe('triggerHandoff', () => {
    it('assigns an available agent, stores one summary note, requests handover and records an audit event', async () => {
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(conversationsMock.assignConversation).toHaveBeenCalledWith(
        // assignedById must be a valid User id (the picked agent when the
        // requester is an anonymous visitor), never the visitor UUID.
        'convo-1',
        'agent-1',
        'agent-1',
      );
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: expect.stringContaining('[AI SUMMARY]'),
          type: 'INTERNAL_NOTE',
        }),
      );
      expect(conversationsMock.requestHandover).toHaveBeenCalledWith('convo-1', 'visitor-1');
      expect(prismaMock.auditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'ELLINEA_HANDOFF_REQUESTED',
            meta: expect.objectContaining({ assigned: true, assigneeId: 'agent-1' }),
          }),
        }),
      );
      expect(result.success).toBe(true);
      expect(result.assigned).toBe(true);
    });

    it('does not claim assignment when no agent session exists', async () => {
      prismaMock.session.count.mockResolvedValue(0);

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(conversationsMock.assignConversation).not.toHaveBeenCalled();
      expect(conversationsMock.requestHandover).toHaveBeenCalledWith('convo-1', 'visitor-1');
      expect(result.success).toBe(true);
      expect(result.assigned).toBe(false);
    });

    it('applies no side effects when the requester does not own the conversation', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue(null);

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(result.success).toBe(false);
      expect(result.assigned).toBe(false);
      expect(conversationsMock.requestHandover).not.toHaveBeenCalled();
      expect(conversationsMock.assignConversation).not.toHaveBeenCalled();
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
    });

    it('skips summary, assignment, notifications and audit when an active assignment already exists', async () => {
      mockHandoffState({ activeAssignment: true });
      prismaMock.session.count.mockResolvedValue(1);

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      // No duplicate summary note
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      // No duplicate assignment
      expect(conversationsMock.assignConversation).not.toHaveBeenCalled();
      // No duplicate handover notification
      expect(conversationsMock.requestHandover).not.toHaveBeenCalled();
      // No duplicate audit event
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
      // Still reports success
      expect(result.success).toBe(true);
      expect(result.assigned).toBe(true);
    });

    it('returns a confirmed no-op when a previous handoff already completed (audit row present)', async () => {
      mockHandoffState({ priorHandoff: true });
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      expect(conversationsMock.assignConversation).not.toHaveBeenCalled();
      expect(conversationsMock.requestHandover).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    it('re-runs the handover on retry after a partially failed attempt without duplicating the summary note', async () => {
      mockHandoffState({ summaryWritten: true });
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      // Summary note exists from the failed attempt — not written again
      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      // The handover itself is retried
      expect(conversationsMock.requestHandover).toHaveBeenCalledWith('convo-1', 'visitor-1');
      expect(result.success).toBe(true);
      expect(result.assigned).toBe(true);
    });

    it('returns a confirmed no-op when the conversation is already in NEEDS_HUMAN', async () => {
      mockHandoffState({ needsHuman: true });
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
      expect(conversationsMock.assignConversation).not.toHaveBeenCalled();
      expect(conversationsMock.requestHandover).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
      expect(result.success).toBe(true);
    });

    it('serialised concurrent retries produce exactly one set of handoff side effects', async () => {
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      // Concurrent requests for one conversation are chained in-process: the
      // first runs to completion, and the second — started behind it — observes
      // the winner's persisted effects (assignment active, status
      // NEEDS_HUMAN) and returns as an idempotent no-op.
      const states: Array<{ activeAssignment?: boolean; needsHuman?: boolean }> = [
        {},
        { activeAssignment: true, needsHuman: true },
      ];
      let calls = 0;
      prismaMock.$transaction.mockImplementation(
        async (fn: (tx: unknown) => Promise<unknown>) => {
          const state = states[Math.min(calls, states.length - 1)];
          calls += 1;
          return fn({
            $queryRaw: jest.fn().mockResolvedValue([]),
            conversation: {
              findUnique: jest.fn().mockResolvedValue(
                state.needsHuman ? { status: 'NEEDS_HUMAN' } : { status: 'OPEN' },
              ),
            },
            conversationAssignment: {
              findFirst: jest.fn().mockResolvedValue(
                state.activeAssignment ? { id: 'assign-1' } : null,
              ),
            },
            auditEvent: { findFirst: jest.fn().mockResolvedValue(null) },
            message: { findFirst: jest.fn().mockResolvedValue(null) },
          } as never);
        },
      );

      const [r1, r2] = await Promise.all([
        service.triggerHandoff('convo-1', { requesterId: 'visitor-1', visitorId: 'visitor-1' }),
        service.triggerHandoff('convo-1', { requesterId: 'visitor-1', visitorId: 'visitor-1' }),
      ]);

      expect(r1.success).toBe(true);
      expect(r2.success).toBe(true);
      // One assignment, one summary note, one handover notification, one audit row
      expect(conversationsMock.assignConversation).toHaveBeenCalledTimes(1);
      expect(conversationsMock.addMessage).toHaveBeenCalledTimes(1);
      expect(conversationsMock.requestHandover).toHaveBeenCalledTimes(1);
      expect(prismaMock.auditEvent.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('create_enquiry tool argument validation', () => {
    it('accepts a well-formed enquiry payload', () => {
      const parsed = ellineaEnquiryArgsSchema.safeParse({
        listingId: 'listing-1',
        senderEmail: 'visitor@example.com',
        message: 'I would like to view this property.',
        senderPhone: '+254700000000',
      });
      expect(parsed.success).toBe(true);
    });

    it('rejects an invalid sender email', () => {
      const parsed = ellineaEnquiryArgsSchema.safeParse({
        listingId: 'listing-1',
        senderEmail: 'not-an-email',
        message: 'Hello',
      });
      expect(parsed.success).toBe(false);
    });

    it('rejects an over-long message', () => {
      const parsed = ellineaEnquiryArgsSchema.safeParse({
        listingId: 'listing-1',
        senderEmail: 'visitor@example.com',
        message: 'x'.repeat(2001),
      });
      expect(parsed.success).toBe(false);
    });

    it('rejects a missing listingId', () => {
      const parsed = ellineaEnquiryArgsSchema.safeParse({
        senderEmail: 'visitor@example.com',
        message: 'Hello',
      });
      expect(parsed.success).toBe(false);
    });
  });

  describe('enquiry rate limit (3/hour/IP)', () => {
    it('rejects further enquiries once the hourly budget is exhausted (P2002 at cap)', async () => {
      // updateMany returns 0 (row at cap), create fails with the unique violation
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
      );
      prismaMock.rateLimitCounter.findUnique.mockResolvedValue({ count: 3 });

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(false);
    });

    it('allows an uncounted enquiry when accounting fails transiently (non-P2002)', async () => {
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(new Error('connection reset'));

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(true);
    });

    it('allows the loser of a first-window create race (row created at count 1 by a concurrent request)', async () => {
      // updateMany: no row yet; create loses the concurrent-create race with a
      // unique violation; the retry updateMany then matches the winner's
      // under-cap row — the request must be counted and allowed.
      prismaMock.rateLimitCounter.updateMany
        .mockResolvedValueOnce({ count: 0 })
        .mockResolvedValueOnce({ count: 1 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
      );

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(true);
      expect(prismaMock.rateLimitCounter.updateMany).toHaveBeenCalledTimes(2);
    });

    it('allows an under-cap row verified after a create-race P2002', async () => {
      // Retry increment misses and the create fails with the unique violation,
      // but the re-read shows the row at count 1 (< cap): the cap was never
      // reached, so the request must be allowed.
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
      );
      prismaMock.rateLimitCounter.findUnique.mockResolvedValue({ count: 1 });

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(true);
      expect(prismaMock.rateLimitCounter.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            key_windowStart: expect.objectContaining({ key: '203.0.113.9' }),
          }),
        }),
      );
    });

    it('rejects only when the re-read row is verifiably at the cap', async () => {
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
      );
      prismaMock.rateLimitCounter.findUnique.mockResolvedValue({ count: 3 });

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(false);
    });

    it('counts a permitted enquiry against the caller IP budget (updateMany path)', async () => {
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 1 });

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(true);
      expect(prismaMock.rateLimitCounter.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ key: '203.0.113.9' }),
          data: { count: { increment: 1 } },
        }),
      );
    });

    it('creates a new row when no existing under-cap row exists (first request)', async () => {
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockResolvedValue({});

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(true);
      expect(prismaMock.rateLimitCounter.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ key: '203.0.113.9', count: 1 }),
        }),
      );
    });

    it('shares one budget with the public enquiry endpoint (raw IP key, 3600s window)', async () => {
      // The public listings enquiry endpoint's RateLimitGuard uses the raw
      // request IP as its counter key with a 3600s window. The AI path must
      // read and write that exact namespace so both paths draw from a single
      // per-IP budget.
      prismaMock.rateLimitCounter.updateMany.mockImplementation(
        async (args: { where: { key: string; windowStart: Date; count: { lt: number } } }) => {
          expect(args.where.key).toBe('203.0.113.9');
          const bucketMs = 3600 * 1000;
          const expectedStart = new Date(Math.floor(Date.now() / bucketMs) * bucketMs);
          expect(args.where.windowStart.getTime()).toBe(expectedStart.getTime());
          // Simulate cap reached
          return { count: 0 };
        },
      );
      prismaMock.rateLimitCounter.create.mockRejectedValue(
        Object.assign(new Error('Unique constraint failed'), { code: 'P2002' }),
      );
      prismaMock.rateLimitCounter.findUnique.mockResolvedValue({ count: 3 });

      const allowed = await service.enforceEnquiryBudget('203.0.113.9');

      expect(allowed).toBe(false);
    });
  });

  describe('property link resolution', () => {
    it('builds listing URLs on the public /properties/[slug] detail route', () => {
      const url = buildListingUrl('two-bed-westlands-a1b2c3');
      expect(url).toBe('https://kejalens.ellines.co.ke/properties/two-bed-westlands-a1b2c3');
      expect(url).not.toContain('/listings/');
    });

    it('keeps every slug segment on the /properties route prefix', () => {
      for (const slug of ['kiambu-plot-42', 'nyali-villa-zz9']) {
        expect(buildListingUrl(slug)).toMatch(
          /^https:\/\/kejalens\.ellines\.co\.ke\/properties\/[^/]+$/,
        );
      }
    });

    it('directs the model to /properties/<slug> links and never /listings/', () => {
      expect(SYSTEM_PROMPT).toContain('/properties/<slug>');
      expect(SYSTEM_PROMPT).toContain('/explore');
      expect(SYSTEM_PROMPT).not.toContain('/listings/');
    });
  });

  describe('provider request construction (malformed-request regression)', () => {
    const toolCall = {
      id: 'call-9',
      type: 'function' as const,
      function: { name: 'search_properties', arguments: '{"q":"apartment"}' },
    };
    const expectedToolNames = ['search_properties', 'create_enquiry', 'request_handoff'];
    const expectedContext = [
      { role: 'user', content: 'visitor-oldest' },
      { role: 'assistant', content: 'ai-oldest' },
      { role: 'user', content: 'visitor-newest' },
      { role: 'assistant', content: 'ai-newest' },
    ];

    beforeEach(() => {
      process.env.OPENAI_API_KEY = 'test-key';
      // Rows as Prisma returns them for the desc-ordered newest-first query.
      prismaMock.message.findMany.mockResolvedValue([
        { type: 'AI_RESPONSE', body: 'ai-newest' },
        { type: 'TEXT', body: 'visitor-newest' },
        { type: 'AI_RESPONSE', body: 'ai-oldest' },
        { type: 'TEXT', body: 'visitor-oldest' },
      ]);
      listingsMock.searchListings.mockResolvedValue({ total: 0, hits: [] });
      conversationsMock.addMessage.mockResolvedValue({});
      mockOpenAiCreate.mockReset();
      mockOpenAiCreate.mockResolvedValue({
        choices: [{ message: { role: 'assistant', content: 'plain answer' } }],
      });
    });

    afterEach(() => {
      delete process.env.OPENAI_API_KEY;
    });

    it('builds the provider context from TEXT/AI_RESPONSE rows only, newest 10, oldest first', async () => {
      await service.chat('convo-1', 'find me a house', undefined, 'visitor-1');

      // The context query itself must carry the type filter, soft-delete
      // filter, newest-first ordering and the LAST-N take.
      expect(prismaMock.message.findMany).toHaveBeenCalledWith({
        where: {
          conversationId: 'convo-1',
          deletedAt: null,
          type: { in: ['TEXT', 'AI_RESPONSE'] },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: { type: true, body: true },
      });

      // And the initial request must serialise those rows oldest-first with
      // TEXT -> user and AI_RESPONSE -> assistant roles, behind the system turn.
      const initialRequest = mockOpenAiCreate.mock.calls[0][0];
      expect(initialRequest.model).toBe('gpt-4o-mini');
      expect(initialRequest.messages).toEqual([
        { role: 'system', content: SYSTEM_PROMPT },
        ...expectedContext,
      ]);
      expect(initialRequest.tools.map((t: { function: { name: string } }) => t.function.name)).toEqual(
        expectedToolNames,
      );
      expect(initialRequest.tool_choice).toBe('auto');
    });

    it('re-declares tools/tool_choice on the tool-result follow-up and matches tool_call ids', async () => {
      mockOpenAiCreate
        .mockResolvedValueOnce({
          choices: [{ message: { role: 'assistant', content: null, tool_calls: [toolCall] } }],
        })
        .mockResolvedValueOnce({
          choices: [{ message: { role: 'assistant', content: 'nothing matched nearby' } }],
        });

      const result = await service.chat('convo-1', 'any apartments?', undefined, 'visitor-1');

      expect(mockOpenAiCreate).toHaveBeenCalledTimes(2);
      const followUpRequest = mockOpenAiCreate.mock.calls[1][0];
      // A follow-up whose messages reference tool calls must still declare its
      // tools, or OpenAI-compatible providers reject it as malformed.
      expect(followUpRequest.tool_choice).toBe('auto');
      expect(
        followUpRequest.tools.map((t: { function: { name: string } }) => t.function.name),
      ).toEqual(expectedToolNames);
      expect(followUpRequest.messages).toEqual([
        { role: 'system', content: SYSTEM_PROMPT },
        ...expectedContext,
        // Normalised assistant turn: string content (never null) + tool_calls.
        { role: 'assistant', content: '', tool_calls: [toolCall] },
        // Tool result keyed by the provider's tool_call id.
        { role: 'tool', tool_call_id: 'call-9', content: '{"found":0,"hits":[]}' },
      ]);
      expect(listingsMock.searchListings).toHaveBeenCalledWith(
        expect.objectContaining({ q: 'apartment', pageSize: 5 }),
      );
      expect(result.text).toBe('nothing matched nearby');
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: 'nothing matched nearby',
          type: 'AI_RESPONSE',
        }),
      );
    });

    it('answers directly without a follow-up when the provider returns no tool calls', async () => {
      const result = await service.chat('convo-1', 'how does renting work?', undefined, 'visitor-1');

      expect(mockOpenAiCreate).toHaveBeenCalledTimes(1);
      expect(result.text).toBe('plain answer');
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({ body: 'plain answer', type: 'AI_RESPONSE' }),
      );
    });

    it('falls back to the unavailable reply when provider content is blank', async () => {
      mockOpenAiCreate.mockResolvedValue({
        choices: [{ message: { role: 'assistant', content: '   ' } }],
      });

      const result = await service.chat('convo-1', 'hello', undefined, 'visitor-1');

      expect(result.text).toContain('Ellinea is currently unavailable');
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: expect.stringContaining('Ellinea is currently unavailable'),
          type: 'AI_RESPONSE',
        }),
      );
    });

    it('returns the honest unavailable reply and still persists it when the provider errors', async () => {
      mockOpenAiCreate.mockRejectedValue(new Error('provider 500'));

      const result = await service.chat('convo-1', 'hello', undefined, 'visitor-1');

      expect(result.unavailable).toBe(true);
      expect(result.text).toContain('Ellinea is currently unavailable');
      expect(messagesMock.sendMessage).toHaveBeenCalledTimes(1);
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: expect.stringContaining('Ellinea is currently unavailable'),
          type: 'AI_RESPONSE',
        }),
      );
    });

    it('summarises the handoff from the same filtered context window (20 turns)', async () => {
      mockOpenAiCreate.mockResolvedValue({
        choices: [{ message: { role: 'assistant', content: 'Visitor wants a cheap apartment.' } }],
      });

      await service.triggerHandoff(
        'convo-1',
        { requesterId: 'visitor-1', visitorId: 'visitor-1' },
        'test-key',
      );

      expect(prismaMock.message.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            conversationId: 'convo-1',
            type: { in: ['TEXT', 'AI_RESPONSE'] },
          }),
          take: 20,
        }),
      );
      const summaryRequest = mockOpenAiCreate.mock.calls[0][0];
      expect(summaryRequest.messages).toEqual([
        expect.objectContaining({ role: 'system' }),
        {
          role: 'user',
          content:
            'Visitor: visitor-oldest\nEllinea: ai-oldest\nVisitor: visitor-newest\nEllinea: ai-newest',
        },
      ]);
      expect(conversationsMock.addMessage).toHaveBeenCalledWith(
        'convo-1',
        expect.objectContaining({
          body: '[AI SUMMARY] Visitor wants a cheap apartment.',
          type: 'INTERNAL_NOTE',
        }),
      );
    });
  });
});
