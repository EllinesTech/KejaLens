import { NotFoundException } from '@nestjs/common';
import { EllineaController } from './ellinea.controller';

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

function fakeReq(ip = '203.0.113.9', user?: { userId: string }) {
  return { ip, headers: {}, ...(user ? { user } : {}) } as never;
}

describe('EllineaController', () => {
  let controller: EllineaController;

  beforeEach(() => {
    controller = makeController();
    jest.clearAllMocks();
    delete process.env.OPENAI_API_KEY;
  });

  describe('POST /ellinea/chat', () => {
    it('creates a new WEB_CHAT conversation and passes the caller IP through', async () => {
      conversationsMock.createConversation.mockResolvedValue({ id: 'convo-new' });
      ellineaMock.chat.mockResolvedValue({
        text: 'Hello!',
        handoffTriggered: true,
        handoffAssigned: true,
      });

      const result = await controller.chat(
        { message: 'Find me a home', visitorId: 'visitor-1' },
        fakeReq(),
      );

      expect(conversationsMock.createConversation).toHaveBeenCalledWith({
        channel: 'WEB_CHAT',
        userId: undefined,
        visitorId: 'visitor-1',
      });
      expect(ellineaMock.chat).toHaveBeenCalledWith(
        'convo-new',
        'Find me a home',
        undefined,
        'visitor-1',
        '203.0.113.9',
      );
      expect(result).toEqual({
        reply: 'Hello!',
        conversationId: 'convo-new',
        handoffTriggered: true,
        handoffAssigned: true,
      });
    });

    it('returns 404 with no side effects for a conversationId the visitor does not own', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);

      await expect(
        controller.chat(
          { conversationId: 'convo-other-visitor', message: 'hi', visitorId: 'visitor-1' },
          fakeReq(),
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.chat).not.toHaveBeenCalled();
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
    });

    it('lets the owning visitor continue an existing conversation', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.chat.mockResolvedValue({ text: 'Sure' });

      const result = await controller.chat(
        { conversationId: 'convo-1', message: 'hi', visitorId: 'visitor-1' },
        fakeReq(),
      );

      expect(ellineaMock.assertConversationAccess).toHaveBeenCalledWith('convo-1', {
        userId: undefined,
        visitorId: 'visitor-1',
      });
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
      expect(result.conversationId).toBe('convo-1');
    });

    it('threads a verified authenticated participant identity into ownership and chat', async () => {
      // req.user is only ever populated by OptionalSessionGuard after the
      // bearer token passes signature, expiry and session checks.
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.chat.mockResolvedValue({ text: 'Sure' });

      const result = await controller.chat(
        { conversationId: 'convo-1', message: 'hi' },
        fakeReq('203.0.113.9', { userId: 'user-1' }),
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

      await expect(
        controller.chat(
          { conversationId: 'convo-other-user', message: 'hi' },
          fakeReq('203.0.113.9', { userId: 'user-1' }),
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.chat).not.toHaveBeenCalled();
      expect(conversationsMock.createConversation).not.toHaveBeenCalled();
    });
  });

  describe('POST /ellinea/handoff', () => {
    it('throws 404 before any handoff side effect when ownership fails', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(false);

      await expect(
        controller.handoff(
          { conversationId: 'convo-other-visitor', visitorId: 'visitor-1' },
          fakeReq(),
        ),
      ).rejects.toThrow(NotFoundException);

      expect(ellineaMock.triggerHandoff).not.toHaveBeenCalled();
    });

    it('passes requester identity through and surfaces confirmed assignment', async () => {
      ellineaMock.assertConversationAccess.mockResolvedValue(true);
      ellineaMock.triggerHandoff.mockResolvedValue({
        success: true,
        assigned: true,
        availability: { available: true, agentCount: 1 },
      });

      const result = await controller.handoff(
        { conversationId: 'convo-1', visitorId: 'visitor-1' },
        fakeReq(),
      );

      expect(ellineaMock.triggerHandoff).toHaveBeenCalledWith(
        'convo-1',
        { requesterId: 'visitor-1', userId: undefined, visitorId: 'visitor-1' },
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

      const result = await controller.handoff(
        { conversationId: 'convo-1', visitorId: 'visitor-1' },
        fakeReq(),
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
        fakeReq('203.0.113.9', { userId: 'user-1' }),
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
    it('returns the cached availability payload', async () => {
      ellineaMock.checkAgentAvailability.mockResolvedValue({ available: true, agentCount: 2 });

      const result = await controller.availability();

      expect(result).toEqual({ available: true, agentCount: 2 });
    });
  });
});
