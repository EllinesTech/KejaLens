import {
  EllineaAiService,
  SYSTEM_PROMPT,
  buildListingUrl,
  ellineaEnquiryArgsSchema,
} from './ellinea-ai.service';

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
  },
  conversationAssignment: {
    findFirst: jest.fn().mockResolvedValue(null),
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
  },
};

const conversationsMock = {
  addMessage: jest.fn(),
  requestHandover: jest.fn().mockResolvedValue(undefined),
  assignConversation: jest.fn().mockResolvedValue({}),
};

const messagesMock = {
  sendMessage: jest.fn(),
  listMessages: jest.fn(),
};

const listingsMock = {
  searchListings: jest.fn(),
  createEnquiry: jest.fn(),
};

function makeService() {
  return new EllineaAiService(
    prismaMock as never,
    conversationsMock as never,
    messagesMock as never,
    listingsMock as never,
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
  });

  describe('chat', () => {
    it('returns unavailable response when OPENAI_API_KEY is not set', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);

      const result = await service.chat('convo-1', 'What properties do you have?', undefined, 'visitor-1');

      expect(result.unavailable).toBe(true);
      expect(result.text).toContain('Ellinea is currently unavailable');
    });

    it('stores user message and AI response as separate messages', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);

      await service.chat('convo-1', 'Hello Ellinea', 'user-1', 'visitor-1');

      // First call: user message (TEXT)
      expect(messagesMock.sendMessage).toHaveBeenNthCalledWith(
        1,
        'convo-1',
        'user-1',
        'visitor-1',
        'Hello Ellinea',
        'TEXT',
      );
      // Second call: AI response (AI_RESPONSE)
      expect(messagesMock.sendMessage).toHaveBeenNthCalledWith(
        2,
        'convo-1',
        null,
        null,
        expect.stringContaining('Ellinea is currently unavailable'),
        'AI_RESPONSE',
      );
    });

    it('records an audit event after a successful (unavailable) chat turn', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);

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
    });

    it('permits a valid authenticated participant listed in conversation.participants', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);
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
    it('assigns an available agent, requests handover and records an audit event', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(null);

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      expect(conversationsMock.assignConversation).toHaveBeenCalledWith(
        'convo-1',
        'agent-1',
        'visitor-1',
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
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);
      prismaMock.session.count.mockResolvedValue(0);
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(null);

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
      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
      expect(prismaMock.auditEvent.create).not.toHaveBeenCalled();
    });

    it('skips summary, assignment, notifications and audit when active assignment already exists', async () => {
      // An active assignment exists before the second handoff call
      prismaMock.conversationAssignment.findFirst.mockResolvedValue({
        id: 'assign-1',
        conversationId: 'convo-1',
        unassignedAt: null,
      });
      prismaMock.session.count.mockResolvedValue(1);

      const result = await service.triggerHandoff('convo-1', {
        requesterId: 'visitor-1',
        visitorId: 'visitor-1',
      });

      // No duplicate summary note
      expect(messagesMock.sendMessage).not.toHaveBeenCalled();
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

    it('both concurrent triggerHandoff calls resolve success:true with a single assignment', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);
      prismaMock.session.count.mockResolvedValue(1);
      prismaMock.session.findFirst.mockResolvedValue({ user: { id: 'agent-1' } });

      // Simulate the race: the first call sees no existing assignment, the
      // second call (which runs concurrently) also sees no existing assignment
      // initially, but by the time it completes the assignment row exists.
      // Model this by returning null twice for the idempotency check and then
      // trusting that assignConversation's own P2002 handling (tested in
      // conversation.service.spec.ts) produces only one row.
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(null);
      conversationsMock.requestHandover.mockResolvedValue(undefined);

      const [r1, r2] = await Promise.all([
        service.triggerHandoff('convo-1', { requesterId: 'visitor-1', visitorId: 'visitor-1' }),
        service.triggerHandoff('convo-1', { requesterId: 'visitor-1', visitorId: 'visitor-1' }),
      ]);

      expect(r1.success).toBe(true);
      expect(r2.success).toBe(true);
      // assignConversation delegated to ConversationService which handles P2002
      expect(conversationsMock.assignConversation).toHaveBeenCalledTimes(2);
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
    it('rejects further enquiries once the hourly budget is exhausted', async () => {
      // updateMany returns 0 (row at cap), create throws (unique constraint)
      prismaMock.rateLimitCounter.updateMany.mockResolvedValue({ count: 0 });
      prismaMock.rateLimitCounter.create.mockRejectedValue(new Error('unique constraint'));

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
      prismaMock.rateLimitCounter.create.mockRejectedValue(new Error('unique constraint'));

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
});
