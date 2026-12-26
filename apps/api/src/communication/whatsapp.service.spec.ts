import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import * as envModule from '../config/env';

const prismaMock = {
  conversation: {
    findFirst: jest.fn(),
    update: jest.fn(),
  },
  conversationParticipant: {
    create: jest.fn(),
    findFirst: jest.fn(),
  },
  message: {
    upsert: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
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
  let getEnvSpy: jest.SpyInstance;

  beforeEach(() => {
    service = makeService();
    jest.clearAllMocks();
    // Default: env vars absent (stub mode)
    getEnvSpy = jest.spyOn(envModule, 'getEnv').mockReturnValue({
      NODE_ENV: 'test',
      WHATSAPP_TOKEN: '',
      WHATSAPP_PHONE_NUMBER_ID: '',
      WHATSAPP_VERIFY_TOKEN: '',
    } as never);
  });

  afterEach(() => {
    getEnvSpy.mockRestore();
  });

  describe('verifyWebhook', () => {
    it('returns challenge when mode is subscribe and token matches', () => {
      getEnvSpy.mockReturnValue({ WHATSAPP_VERIFY_TOKEN: 'my-secret-token' } as never);
      const result = service.verifyWebhook('subscribe', 'my-secret-token', 'abc123');
      expect(result).toBe('abc123');
    });

    it('throws UnauthorizedException when token does not match', () => {
      getEnvSpy.mockReturnValue({ WHATSAPP_VERIFY_TOKEN: 'correct-token' } as never);
      expect(() =>
        service.verifyWebhook('subscribe', 'wrong-token', 'abc123'),
      ).toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException when mode is not subscribe', () => {
      getEnvSpy.mockReturnValue({ WHATSAPP_VERIFY_TOKEN: 'token' } as never);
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

    it('sets message status to SENT when API returns 200', async () => {
      getEnvSpy.mockReturnValue({
        WHATSAPP_TOKEN: 'test-token',
        WHATSAPP_PHONE_NUMBER_ID: 'phone-id-123',
      } as never);
      prismaMock.message.update.mockResolvedValue({});

      const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => '',
      } as Response);

      await service.sendOutbound('+254748255466', 'Hello', 'msg-db-id');

      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-db-id' },
        data: { status: 'SENT' },
      });

      fetchMock.mockRestore();
    });

    it('sets message status to FAILED when API returns non-200', async () => {
      getEnvSpy.mockReturnValue({
        WHATSAPP_TOKEN: 'test-token',
        WHATSAPP_PHONE_NUMBER_ID: 'phone-id-123',
      } as never);
      prismaMock.message.update.mockResolvedValue({});

      const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 400,
        text: async () => 'Bad Request',
      } as Response);

      await service.sendOutbound('+254748255466', 'Hello', 'msg-db-id');

      expect(prismaMock.message.update).toHaveBeenCalledWith({
        where: { id: 'msg-db-id' },
        data: { status: 'FAILED' },
      });

      fetchMock.mockRestore();
    });
  });

  describe('sendOutboundForConversation', () => {
    it('throws BadRequestException when last inbound is older than 24 hours', async () => {
      prismaMock.message.findFirst
        .mockResolvedValueOnce(null) // idempotency check: no duplicate
        .mockResolvedValueOnce({
          id: 'old-inbound',
          createdAt: new Date(Date.now() - 25 * 60 * 60 * 1000), // 25 hours ago
        });

      await expect(
        service.sendOutboundForConversation('conv-id', 'Hello', 'sender-id'),
      ).rejects.toThrow(BadRequestException);
    });

    it('returns early without calling fetch when duplicate detected within 60 s', async () => {
      prismaMock.message.findFirst.mockResolvedValueOnce({
        id: 'recent-sent',
        type: 'WHATSAPP_OUTBOUND',
        status: 'SENT',
        body: 'Hello',
        createdAt: new Date(Date.now() - 10_000), // 10 seconds ago
      });

      const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        text: async () => '',
      } as Response);

      await service.sendOutboundForConversation('conv-id', 'Hello', 'sender-id');

      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock.mockRestore();
    });
  });
});
