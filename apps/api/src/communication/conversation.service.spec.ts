import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConversationService } from './conversation.service';

const prismaMock = {
  conversation: {
    create: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn().mockResolvedValue(0),
    update: jest.fn(),
  },
  conversationParticipant: {
    updateMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
  },
  conversationAssignment: {
    create: jest.fn(),
  },
  message: {
    create: jest.fn(),
  },
};

const notificationsMock = {
  dispatch: jest.fn().mockResolvedValue(undefined),
};

function makeService() {
  return new ConversationService(prismaMock as never, notificationsMock as never);
}

describe('ConversationService', () => {
  let service: ConversationService;

  beforeEach(() => {
    service = makeService();
    jest.clearAllMocks();
  });

  describe('createConversation', () => {
    it('creates conversation and participant when userId provided', async () => {
      const fakeConvo = {
        id: 'convo-1',
        channel: 'WEB_CHAT',
        status: 'OPEN',
        participants: [{ userId: 'user-1', role: 'CUSTOMER' }],
      };
      prismaMock.conversation.create.mockResolvedValue(fakeConvo);

      const result = await service.createConversation({
        channel: 'WEB_CHAT',
        userId: 'user-1',
      });

      expect(result.id).toBe('convo-1');
      expect(prismaMock.conversation.create).toHaveBeenCalledTimes(1);
      const createArg = prismaMock.conversation.create.mock.calls[0][0];
      expect(createArg.data.participants.create).toMatchObject({
        userId: 'user-1',
        role: 'CUSTOMER',
      });
    });
  });

  describe('addMessage', () => {
    it('creates message and increments unreadCount for other participants', async () => {
      const fakeMsg = { id: 'msg-1', body: 'Hello', conversationId: 'convo-1' };
      prismaMock.message.create.mockResolvedValue(fakeMsg);
      prismaMock.conversationParticipant.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.conversation.update.mockResolvedValue({});
      // No other userId participants to notify
      prismaMock.conversationParticipant.findMany.mockResolvedValue([]);

      const result = await service.addMessage('convo-1', {
        senderId: 'user-1',
        body: 'Hello',
        type: 'TEXT',
      });

      expect(result.id).toBe('msg-1');
      expect(prismaMock.conversationParticipant.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { unreadCount: { increment: 1 } },
        }),
      );
    });
  });

  describe('markRead', () => {
    it('zeroes unreadCount for the given participant', async () => {
      prismaMock.conversationParticipant.updateMany.mockResolvedValue({ count: 1 });

      await service.markRead('convo-1', 'user-1');

      expect(prismaMock.conversationParticipant.updateMany).toHaveBeenCalledWith({
        where: { conversationId: 'convo-1', userId: 'user-1' },
        data: { unreadCount: 0 },
      });
    });
  });

  describe('requestHandover', () => {
    it('sets conversation status to NEEDS_HUMAN', async () => {
      prismaMock.conversation.update.mockResolvedValue({ id: 'convo-1', status: 'NEEDS_HUMAN' });
      prismaMock.conversationParticipant.findMany.mockResolvedValue([]);

      await service.requestHandover('convo-1', 'user-1');

      expect(prismaMock.conversation.update).toHaveBeenCalledWith({
        where: { id: 'convo-1' },
        data: { status: 'NEEDS_HUMAN' },
      });
    });
  });

  describe('getConversation', () => {
    it('throws ForbiddenException when requester is not a participant', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        id: 'convo-1',
        participants: [{ userId: 'other-user' }],
        messages: [],
        assignments: [],
      });

      await expect(
        service.getConversation('convo-1', 'requester-id', ['SEEKER']),
      ).rejects.toThrow(ForbiddenException);
    });

    it('returns conversation when requester is a participant', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [{ userId: 'user-1' }],
        messages: [],
        assignments: [],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'user-1', ['SEEKER']);
      expect(result.id).toBe('convo-1');
    });

    it('throws NotFoundException when conversation does not exist', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue(null);

      await expect(
        service.getConversation('missing', 'user-1', ['SEEKER']),
      ).rejects.toThrow(NotFoundException);
    });

    it('allows ADMIN to access any conversation without being a participant', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [{ userId: 'other-user' }],
        messages: [],
        assignments: [],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'admin-id', ['ADMIN']);
      expect(result.id).toBe('convo-1');
    });
  });
});
