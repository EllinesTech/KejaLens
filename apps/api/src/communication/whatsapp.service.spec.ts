import { UnauthorizedException } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';

const prismaMock = {
  conversation: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  conversationParticipant: {
    create: jest.fn(),
  },
  message: {
    upsert: jest.fn(),
  },
};

const conversationsMock = {
  createConversation: jest.fn(),
};

const messagesMock = {
  sendMessage: jest.fn(),
};

const mailMock = {
  send: jest.fn(),
};

function makeService() {
  return new WhatsappService(
    prismaMock as never,
    conversationsMock as never,
    messagesMock as never,
    mailMock as never,
  );
}

describe('WhatsappService', () => {
  let service: WhatsappService;

  beforeEach(() => {
    service = makeService();
    jest.clearAllMocks();
    delete process.env.WHATSAPP_VERIFY_TOKEN;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_TOKEN;
  });

  describe('verifyWebhook', () => {
    it('returns challenge when mode is subscribe and token matches', () => {
      process.env.WHATSAPP_VERIFY_TOKEN = 'my-secret-token';
      const result = service.verifyWebhook('subscribe', 'my-secret-token', 'abc123');
      expect(result).toBe('abc123');
    });

    it('throws UnauthorizedException when token does not match', () => {
      process.env.WHATSAPP_VERIFY_TOKEN = 'correct-token';
      expect(() =>
        service.verifyWebhook('subscribe', 'wrong-token', 'abc123'),
      ).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when mode is not subscribe', () => {
      process.env.WHATSAPP_VERIFY_TOKEN = 'token';
      expect(() =>
        service.verifyWebhook('unsubscribe', 'token', 'abc123'),
      ).toThrow(UnauthorizedException);
    });
  });

  describe('processInbound', () => {
    it('creates conversation and message for a new phone number', async () => {
      prismaMock.conversation.findFirst.mockResolvedValue(null);
      conversationsMock.createConversation.mockResolvedValue({ id: 'convo-new' });
      prismaMock.conversationParticipant.create.mockResolvedValue({});
      prismaMock.message.upsert.mockResolvedValue({});
      prismaMock.conversation.update.mockResolvedValue({});

      const payload = {
        entry: [
          {
            changes: [
              {
                value: {
                  messages: [
                    {
                      from: '+254748255466',
                      id: 'wamid.abc123',
                      text: { body: 'Hello KejaLens' },
                    },
                  ],
                },
              },
            ],
          },
        ],
      };

      await service.processInbound(payload);

      expect(conversationsMock.createConversation).toHaveBeenCalledTimes(1);
      expect(prismaMock.message.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { whatsappMessageId: 'wamid.abc123' },
          create: expect.objectContaining({
            conversationId: 'convo-new',
            type: 'WHATSAPP_INBOUND',
            body: 'Hello KejaLens',
          }),
        }),
      );
    });
  });

  describe('sendOutbound', () => {
    it('logs stub message when env vars are absent', async () => {
      const logSpy = jest.spyOn(service['logger'], 'log').mockImplementation(() => undefined);

      await service.sendOutbound('+254748255466', 'Hello from KejaLens');

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('[whatsapp:stub]'),
      );
    });
  });
});
