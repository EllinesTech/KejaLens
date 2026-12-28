import { NotFoundException } from '@nestjs/common';
import { EllineaController } from './ellinea.controller';
import { issueVisitorToken, KL_VISITOR_COOKIE } from './visitor-token';

// Set the minimum required env vars before any module that calls getEnv() is loaded.
process.env.DATABASE_URL = 'postgresql://localhost:5432/test';
process.env.MEILISEARCH_HOST = 'http://localhost:7700';
process.env.MEILISEARCH_MASTER_KEY = 'test_key';
process.env.SESSION_SECRET = 'test_session_secret_32_chars_minimum_xyz';

const ellineaMock = {
  assertConversationAccess: jest.fn(),
  chat: jest.fn(),
  triggerHandoff: jest.fn(),
  checkAgentAvailability: jest.fn(),
};

const conversationsMock = {
  createConversation: jest.fn(),
};

function makeController() {
  return new EllineaController(ellineaMock as never, conversationsMock as never);
}

/** Build a fake FastifyRequest with optional kl_visitor cookie and user. */
function fakeReq(
  opts: {
    ip?: string;
    user?: { userId: string };
    visitorCookie?: string;
  } = {},
) {
  const { ip = '203.0.113.9', user, visitorCookie } = opts;
  return {
    ip,
    headers: {},
    cookies: visitorCookie ? { [KL_VISITOR_COOKIE]: visitorCookie } : {},
    ...(user ? { user } : {}),
  } as never;
}

/** Minimal fake FastifyReply that records setCookie calls. */
function fakeReply() {
  const calls: Array<{ name: string; value: string; options: unknown }> = [];
  return {
    setCookie(name: string, value: string, options: unknown) {
      calls.push({ name, value, options });
    },
    _calls: calls,
  } as unknown as import('fastify').FastifyReply & {
    _calls: Array<{ name: string; value: string; options: unknown }>;
  };
}

describe('EllineaController', () => {
  let controller: EllineaController;

  beforeEach(() => {
    controller = makeController();
    jest.clearAllMocks();
    delete process.env.OPENAI_API_KEY;
  });

  describe('POST /ellinea/chat', () => {
    it('creates a new WEB_CHAT conversation with a server-generated visitorId when no cookie', async () => {
      conversationsMock.createConversation.mockResolvedValue({ id: 'convo-new' });
      ellineaMock.chat.mockResolvedValue({
        text: 'Hello!',
        handoffTriggered: true,
        handoffAssigned: true,
      });

      const reply = fakeReply();
      const result = await controller.chat(
        { message: 'Find me a home' },
        fakeReq(),
        reply,
      );

      // A new conversation was created with a server-generated visitorId
      expect(conversationsMock.createConversation).toHaveBeenCalledWith(
        expect.objectContaining({
          channel: 'WEB_CHAT',
          userId: undefined,
          visitorId: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
          ),
        }),
      );
      // The kl_visitor cookie was set
      expect(reply._calls).toHaveLength(1);
      expect(reply._calls[0].name).toBe(KL_VISITOR_COOKIE);
      expect(reply._calls[0].options).toMatchObject({
        httpOnly: true,
        sameSite: 'strict',
        // The cookie must persist for the same 90 days as the HMAC token TTL.
        maxAge: 7776000,
      });

      expect(result).toEqual({
        reply: 'Hello!',
        conversationId: 'convo-new',
        handoffTriggered: true,
        handoffAssigned: true,
      });
    });

    it('reuses the cookie visitorId when a valid kl_visitor cookie is present', async () => {
      const { visitorId, cookieValue } = issueVisitorToken();
      conversationsMock.createConversation.mockResolvedValue({ id: 'convo-new' });
      ellineaMock.chat.mockResolvedValue({ text: 'Hello again!' });

      const reply = fakeReply();
      await controller.chat(
        { message: 'Hi' },
        fakeReq({ visitorCookie: cookieValue }),
        reply,
      );

      expect(conversationsMock.createConversation).toHaveBeenCalledWith(
        expect.objectContaining({ visitorId }),
      );
      // No new cookie when one already exists
      expect(reply._calls).toHaveLength(0);
    });

    it('returns 404 with no side effects for a conversationId the visitor does not own', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);
      const { cookieValue } = issueVisitorToken();
      const reply = fakeReply();

      await expect(
        controller.chat(
          { conversationId: 'convo-other-visitor', message: 'hi' },
          fakeReq({ visitorCookie: cookieValue }),
          reply,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.chat).not.toHaveBeenCalled();
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
    });

    it('returns 404 for a foreign conversationId when no cookie is present', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);
      const reply = fakeReply();

      await expect(
        controller.chat(
          { conversationId: 'convo-other', message: 'hi' },
          fakeReq(),
          reply,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.chat).not.toHaveBeenCalled();
    });

    it('lets the owning visitor continue an existing conversation via cookie', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.chat.mockResolvedValue({ text: 'Sure' });
      const { visitorId, cookieValue } = issueVisitorToken();
      const reply = fakeReply();

      const result = await controller.chat(
        { conversationId: 'convo-1', message: 'hi' },
        fakeReq({ visitorCookie: cookieValue }),
        reply,
      );

      expect(ellineaMock.assertConversationAccess).toHaveBeenCalledWith('convo-1', {
        userId: undefined,
        visitorId,
      });
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
      expect(result.conversationId).toBe('convo-1');
    });

    it('passes cookie-derived visitorId into ellinea.chat, never a body value', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.chat.mockResolvedValue({ text: 'Sure' });
      const { visitorId, cookieValue } = issueVisitorToken();
      const reply = fakeReply();

      await controller.chat(
        { conversationId: 'convo-1', message: 'hi' },
        fakeReq({ visitorCookie: cookieValue }),
        reply,
      );

      expect(ellineaMock.chat).toHaveBeenCalledWith(
        'convo-1',
        'hi',
        undefined,
        visitorId,
        '203.0.113.9',
      );
    });

    it('threads a verified authenticated participant identity into ownership and chat', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.chat.mockResolvedValue({ text: 'Sure' });
      const reply = fakeReply();

      const result = await controller.chat(
        { conversationId: 'convo-1', message: 'hi' },
        fakeReq({ user: { userId: 'user-1' } }),
        reply,
      );

      expect(ellineaMock.assertConversationAccess).toHaveBeenCalledWith('convo-1', {
        userId: 'user-1',
        visitorId: undefined,
      });
      expect(ellineaMock.chat).toHaveBeenCalledWith(
        'convo-1',
        'hi',
        'user-1',
        undefined,
        '203.0.113.9',
      );
      expect(result.conversationId).toBe('convo-1');
    });

    it('returns 404 with no side effects for a conversation an authenticated non-participant targets', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);
      const reply = fakeReply();

      await expect(
        controller.chat(
          { conversationId: 'convo-other-user', message: 'hi' },
          fakeReq({ user: { userId: 'user-1' } }),
          reply,
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.chat).not.toHaveBeenCalled();
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
    });
  });

  describe('POST /ellinea/handoff', () => {
    it('throws 404 before any handoff side effect when ownership fails', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);
      const { cookieValue } = issueVisitorToken();

      await expect(
        controller.handoff(
          { conversationId: 'convo-other-visitor' },
          fakeReq({ visitorCookie: cookieValue }),
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.triggerHandoff).not.toHaveBeenCalled();
    });

    it('passes cookie-derived visitorId through and surfaces confirmed assignment', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.triggerHandoff.mockResolvedValue({
        success: true,
        assigned: true,
        availability: { available: true, agentCount: 1 },
      });
      const { visitorId, cookieValue } = issueVisitorToken();

      const result = await controller.handoff(
        { conversationId: 'convo-1' },
        fakeReq({ visitorCookie: cookieValue }),
      );

      expect(ellineaMock.assertConversationAccess).toHaveBeenCalledWith('convo-1', {
        userId: undefined,
        visitorId,
      });
      expect(ellineaMock.triggerHandoff).toHaveBeenCalledWith(
        'convo-1',
        { requesterId: visitorId, userId: undefined, visitorId },
        undefined,
      );
      expect(result).toEqual({
        success: true,
        assigned: true,
        agentsAvailable: true,
      });
    });

    it('reports assigned: false when no employee could be assigned', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.triggerHandoff.mockResolvedValue({
        success: true,
        assigned: false,
        availability: { available: false, agentCount: 0 },
      });
      const { cookieValue } = issueVisitorToken();

      const result = await controller.handoff(
        { conversationId: 'convo-1' },
        fakeReq({ visitorCookie: cookieValue }),
      );

      expect(result.assigned).toBe(false);
      expect(result.agentsAvailable).toBe(false);
    });

    it('lets a verified authenticated participant trigger handoff after the ownership check passes', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.triggerHandoff.mockResolvedValue({
        success: true,
        assigned: true,
        availability: { available: true, agentCount: 1 },
      });

      const result = await controller.handoff(
        { conversationId: 'convo-1' },
        fakeReq({ user: { userId: 'user-1' } }),
      );

      expect(ellineaMock.assertConversationAccess).toHaveBeenCalledWith('convo-1', {
        userId: 'user-1',
        visitorId: undefined,
      });
      expect(ellineaMock.triggerHandoff).toHaveBeenCalledWith(
        'convo-1',
        { requesterId: 'user-1', userId: 'user-1', visitorId: undefined },
        undefined,
      );
      expect(result).toEqual({
        success: true,
        assigned: true,
        agentsAvailable: true,
      });
    });
  });

  describe('GET /ellinea/availability', () => {
    it('returns exactly { available: boolean } with no agentCount field', async () => {
      ellineaMock.checkAgentAvailability.mockResolvedValue({ available: true, agentCount: 2 });

      const result = await controller.availability();

      expect(result).toEqual({ available: true });
      expect(result).not.toHaveProperty('agentCount');
    });
  });
});
