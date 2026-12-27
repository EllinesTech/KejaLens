import { ForbiddenException } from '@nestjs/common';
import { MessageService } from './message.service';

const prismaMock = {
  conversation: {
    findUnique: jest.fn(),
  },
  message: {
    findMany: jest.fn(),
  },
  conversationParticipant: {
    findMany: jest.fn(),
  },
};

const conversationsMock = {
  addMessage: jest.fn(),
};

function makeService() {
  return new MessageService(prismaMock as never, conversationsMock as never);
}

describe('MessageService', () => {
  let service: MessageService;

  beforeEach(() => {
    service = makeService();
    jest.clearAllMocks();
  });

  describe('getUnreadCount', () => {
    it('sums unreadCount across all participant rows for the user', async () => {
      prismaMock.conversationParticipant.findMany.mockResolvedValue([
        { unreadCount: 3 },
        { unreadCount: 7 },
        { unreadCount: 0 },
      ]);

      const count = await service.getUnreadCount('user-1');

      expect(count).toBe(10);
      expect(prismaMock.conversationParticipant.findMany).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
        select: { unreadCount: true },
      });
    });

    it('returns 0 when user has no participant rows', async () => {
      prismaMock.conversationParticipant.findMany.mockResolvedValue([]);

      const count = await service.getUnreadCount('user-1');
      expect(count).toBe(0);
    });
  });

  describe('listMessages', () => {
    beforeEach(() => {
      // Default: return empty participants (non-privileged)
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'user-1', role: 'CUSTOMER' }],
      });
    });

    it('returns messages ordered by createdAt ascending', async () => {
      const msgs = [
        { id: 'msg-1', body: 'First', createdAt: new Date('2024-01-01') },
        { id: 'msg-2', body: 'Second', createdAt: new Date('2024-01-02') },
      ];
      prismaMock.message.findMany.mockResolvedValue(msgs);

      const result = await service.listMessages('convo-1');

      expect(result).toHaveLength(2);
      expect(prismaMock.message.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { createdAt: 'asc' } }),
      );
    });

    it('applies cursor when provided', async () => {
      prismaMock.message.findMany.mockResolvedValue([]);

      await service.listMessages('convo-1', 'msg-5');

      const whereArg = prismaMock.message.findMany.mock.calls[0][0].where;
      expect(whereArg).toMatchObject({ id: { gt: 'msg-5' } });
    });

    it('filters INTERNAL_NOTE for a customer viewer', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
      });
      prismaMock.message.findMany.mockResolvedValue([]);

      await service.listMessages('convo-1', undefined, 50, 'customer-1', ['SEEKER']);

      const whereArg = prismaMock.message.findMany.mock.calls[0][0].where;
      expect(whereArg).toMatchObject({ type: { not: 'INTERNAL_NOTE' } });
    });

    it('does not filter INTERNAL_NOTE for an ADMIN viewer', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [],
      });
      prismaMock.message.findMany.mockResolvedValue([]);

      await service.listMessages('convo-1', undefined, 50, 'admin-1', ['ADMIN']);

      const whereArg = prismaMock.message.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('type');
    });

    it('does not filter INTERNAL_NOTE for a SUPER_ADMIN viewer', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({ participants: [] });
      prismaMock.message.findMany.mockResolvedValue([]);

      await service.listMessages('convo-1', undefined, 50, 'super-1', ['SUPER_ADMIN']);

      const whereArg = prismaMock.message.findMany.mock.calls[0][0].where;
      expect(whereArg).not.toHaveProperty('type');
    });

    it('does not filter INTERNAL_NOTE for a viewer with no identity (default non-privileged)', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({ participants: [] });
      prismaMock.message.findMany.mockResolvedValue([]);

      // No requesterId/requesterRoles — treated as non-privileged
      await service.listMessages('convo-1');

      const whereArg = prismaMock.message.findMany.mock.calls[0][0].where;
      // No requesterId means canSeeInternalNotes('', [], ...) → false → filter applied
      expect(whereArg).toMatchObject({ type: { not: 'INTERNAL_NOTE' } });
    });
  });

  describe('sendMessage', () => {
    it('calls conversations.addMessage for a TEXT message without privilege check', async () => {
      conversationsMock.addMessage.mockResolvedValue({ id: 'msg-1' });

      const result = await service.sendMessage(
        'convo-1',
        'user-1',
        null,
        'Hello',
        'TEXT',
        'user-1',
        ['SEEKER'],
      );

      expect(result.id).toBe('msg-1');
      expect(conversationsMock.addMessage).toHaveBeenCalledTimes(1);
    });

    it('throws ForbiddenException for a customer attempting type INTERNAL_NOTE', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
      });

      await expect(
        service.sendMessage(
          'convo-1',
          'customer-1',
          null,
          'note',
          'INTERNAL_NOTE',
          'customer-1',
          ['SEEKER'],
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(conversationsMock.addMessage).not.toHaveBeenCalled();
    });

    it('succeeds for an EMPLOYEE sender creating INTERNAL_NOTE', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'emp-1', role: 'EMPLOYEE' }],
      });
      conversationsMock.addMessage.mockResolvedValue({ id: 'msg-2' });

      const result = await service.sendMessage(
        'convo-1',
        'emp-1',
        null,
        'note',
        'INTERNAL_NOTE',
        'emp-1',
        ['EMPLOYEE'],
      );

      expect(result.id).toBe('msg-2');
      expect(conversationsMock.addMessage).toHaveBeenCalledTimes(1);
    });

    it('succeeds for an ADMIN sender creating INTERNAL_NOTE', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [],
      });
      conversationsMock.addMessage.mockResolvedValue({ id: 'msg-3' });

      const result = await service.sendMessage(
        'convo-1',
        'admin-1',
        null,
        'note',
        'INTERNAL_NOTE',
        'admin-1',
        ['ADMIN'],
      );

      expect(result.id).toBe('msg-3');
    });

    it('throws ForbiddenException for a customer attempting type AI_RESPONSE', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
      });

      await expect(
        service.sendMessage(
          'convo-1',
          'customer-1',
          null,
          'ai',
          'AI_RESPONSE',
          'customer-1',
          ['SEEKER'],
        ),
      ).rejects.toThrow(ForbiddenException);
    });

    it('throws ForbiddenException for a customer attempting type SYSTEM', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
      });

      await expect(
        service.sendMessage(
          'convo-1',
          'customer-1',
          null,
          'sys',
          'SYSTEM',
          'customer-1',
          ['SEEKER'],
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });
});
