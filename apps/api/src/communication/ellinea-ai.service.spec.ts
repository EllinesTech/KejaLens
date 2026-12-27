import { EllineaAiService } from './ellinea-ai.service';

const prismaMock = {
  session: {
    count: jest.fn().mockResolvedValue(0),
  },
  auditEvent: {
    create: jest.fn().mockResolvedValue({}),
  },
};

const conversationsMock = {
  addMessage: jest.fn(),
  requestHandover: jest.fn().mockResolvedValue(undefined),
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
  });

  describe('chat', () => {
    it('returns unavailable response when OPENAI_API_KEY is not set', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);

      const result = await service.chat('convo-1', 'What properties do you have?');

      expect(result.unavailable).toBe(true);
      expect(result.text).toContain('Ellinea is currently unavailable');
    });

    it('stores user message and AI response as separate messages', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);

      await service.chat('convo-1', 'Hello Ellinea', 'user-1');

      // First call: user message (TEXT)
      expect(messagesMock.sendMessage).toHaveBeenNthCalledWith(
        1,
        'convo-1',
        'user-1',
        null,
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

      await service.chat('convo-1', 'Hello');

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
    it('calls requestHandover and records an audit event', async () => {
      messagesMock.sendMessage.mockResolvedValue({});
      messagesMock.listMessages.mockResolvedValue([]);
      prismaMock.session.count.mockResolvedValue(1);

      const result = await service.triggerHandoff('convo-1', 'visitor-1');

      expect(conversationsMock.requestHandover).toHaveBeenCalledWith('convo-1', 'visitor-1');
      expect(prismaMock.auditEvent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: 'ELLINEA_HANDOFF_REQUESTED' }),
        }),
      );
      expect(result.success).toBe(true);
    });
  });
});
