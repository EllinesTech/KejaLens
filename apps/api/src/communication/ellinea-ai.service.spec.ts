import { EllineaAiService } from './ellinea-ai.service';

const prismaMock = {};

const conversationsMock = {
  addMessage: jest.fn(),
};

const messagesMock = {
  sendMessage: jest.fn(),
  listMessages: jest.fn(),
};

function makeService() {
  return new EllineaAiService(
    prismaMock as never,
    conversationsMock as never,
    messagesMock as never,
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
  });
});
