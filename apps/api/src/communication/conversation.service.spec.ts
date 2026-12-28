import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ConversationService, canSeeInternalNotes } from './conversation.service';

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
    findFirst: jest.fn(),
  },
  message: {
    create: jest.fn(),
  },
  $transaction: jest.fn(),
};

const notificationsMock = {
  dispatch: jest.fn().mockResolvedValue(undefined),
};

function makeService() {
  return new ConversationService(prismaMock as never, notificationsMock as never);
}

describe('canSeeInternalNotes', () => {
  it('returns true for ADMIN role', () => {
    expect(canSeeInternalNotes('u1', ['ADMIN'], { participants: [] })).toBe(true);
  });

  it('returns true for SUPER_ADMIN role', () => {
    expect(canSeeInternalNotes('u1', ['SUPER_ADMIN'], { participants: [] })).toBe(true);
  });

  it('returns true for EMPLOYEE role', () => {
    expect(canSeeInternalNotes('u1', ['EMPLOYEE'], { participants: [] })).toBe(true);
  });

  it('returns true for a participant whose role is EMPLOYEE', () => {
    const participants = [{ userId: 'u1', role: 'EMPLOYEE' }];
    expect(canSeeInternalNotes('u1', ['SEEKER'], { participants })).toBe(true);
  });

  it('returns false for a CUSTOMER participant', () => {
    const participants = [{ userId: 'u1', role: 'CUSTOMER' }];
    expect(canSeeInternalNotes('u1', ['SEEKER'], { participants })).toBe(false);
  });

  it('returns false for an unrelated user with no special roles', () => {
    expect(canSeeInternalNotes('u2', ['SEEKER'], { participants: [] })).toBe(false);
  });
});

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

    it('does not inflate unread badges or dispatch notifications for INTERNAL_NOTE writes', async () => {
      const fakeMsg = { id: 'msg-note', body: '[AI SUMMARY] ...', conversationId: 'convo-1' };
      prismaMock.message.create.mockResolvedValue(fakeMsg);
      prismaMock.conversationParticipant.updateMany.mockResolvedValue({ count: 1 });
      prismaMock.conversation.update.mockResolvedValue({});
      prismaMock.conversationParticipant.findMany.mockResolvedValue([{ userId: 'emp-1' }]);

      const result = await service.addMessage('convo-1', {
        body: '[AI SUMMARY] ...',
        type: 'INTERNAL_NOTE',
      });

      // The note row itself is still persisted…
      expect(result.id).toBe('msg-note');
      expect(prismaMock.message.create).toHaveBeenCalledTimes(1);
      // …but customer-invisible internal content must not increment unread
      // counts or notify participants who can never read it.
      expect(prismaMock.conversationParticipant.updateMany).not.toHaveBeenCalled();
      expect(prismaMock.conversationParticipant.findMany).not.toHaveBeenCalled();
      expect(notificationsMock.dispatch).not.toHaveBeenCalled();
    });
  });

  describe('listConversations', () => {
    it('strips participant rows from list items for customer viewers', async () => {
      prismaMock.conversation.findMany.mockResolvedValue([
        {
          id: 'convo-1',
          participants: [{ userId: 'customer-1', role: 'CUSTOMER' }, { userId: 'emp-1', role: 'EMPLOYEE' }],
          _count: { messages: 3 },
        },
      ]);
      prismaMock.conversation.count.mockResolvedValue(1);

      const result = await service.listConversations('customer-1', ['SEEKER'], {});

      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
      expect('participants' in result.items[0]).toBe(false);
    });

    it('keeps participant rows for ADMIN viewers', async () => {
      prismaMock.conversation.findMany.mockResolvedValue([
        {
          id: 'convo-1',
          participants: [{ userId: 'emp-1', role: 'EMPLOYEE' }],
          _count: { messages: 3 },
        },
      ]);
      prismaMock.conversation.count.mockResolvedValue(1);

      const result = await service.listConversations('admin-1', ['ADMIN'], {});

      expect(result.items[0]).toHaveProperty('participants');
      expect(
        (result.items[0] as unknown as { participants: { userId: string; role: string }[] })
          .participants,
      ).toEqual([{ userId: 'emp-1', role: 'EMPLOYEE' }]);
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

  describe('assignConversation', () => {
    it('creates a new assignment when none is active', async () => {
      const fakeAssignment = { id: 'assign-1', conversationId: 'convo-1', assignedToId: 'emp-1' };
      // $transaction executes the callback with a tx proxy
      prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => Promise<unknown>) => {
        const txMock = {
          conversationAssignment: {
            findFirst: jest.fn().mockResolvedValue(null),
            create: jest.fn().mockResolvedValue(fakeAssignment),
          },
        };
        return fn(txMock as never);
      });
      prismaMock.conversationParticipant.findUnique.mockResolvedValue(null);
      prismaMock.conversationParticipant.create.mockResolvedValue({});

      const result = await service.assignConversation('convo-1', 'emp-1', 'admin-1');

      expect(result).toEqual(fakeAssignment);
      expect(prismaMock.conversationParticipant.create).toHaveBeenCalledWith({
        data: { conversationId: 'convo-1', userId: 'emp-1', role: 'EMPLOYEE' },
      });
    });

    it('returns the pre-existing active row without calling create again', async () => {
      const existingAssignment = { id: 'assign-1', conversationId: 'convo-1', unassignedAt: null };
      prismaMock.$transaction.mockImplementation(async (fn: (tx: typeof prismaMock) => Promise<unknown>) => {
        const txMock = {
          conversationAssignment: {
            findFirst: jest.fn().mockResolvedValue(existingAssignment),
            create: jest.fn(),
          },
        };
        const result = await fn(txMock as never);
        // create must NOT have been called
        expect(txMock.conversationAssignment.create).not.toHaveBeenCalled();
        return result;
      });
      prismaMock.conversationParticipant.findUnique.mockResolvedValue({ id: 'p-1' }); // already a participant

      const result = await service.assignConversation('convo-1', 'emp-1', 'admin-1');

      expect(result).toEqual(existingAssignment);
    });

    it('converts a P2002 unique violation into returning the existing active row', async () => {
      const existingAssignment = { id: 'assign-1', conversationId: 'convo-1', unassignedAt: null };
      const p2002Error = Object.assign(new Error('Unique constraint failed'), { code: 'P2002' });
      prismaMock.$transaction.mockRejectedValue(p2002Error);
      // After the race the winning row is now readable
      prismaMock.conversationAssignment.findFirst.mockResolvedValue(existingAssignment);
      prismaMock.conversationParticipant.findUnique.mockResolvedValue(null);
      prismaMock.conversationParticipant.create.mockResolvedValue({});

      const result = await service.assignConversation('convo-1', 'emp-1', 'admin-1');

      expect(result).toEqual(existingAssignment);
      expect(prismaMock.conversationAssignment.findFirst).toHaveBeenCalledWith({
        where: { conversationId: 'convo-1', unassignedAt: null },
      });
    });
  });

  describe('getConversation', () => {
    it('throws ForbiddenException when requester is not a participant', async () => {
      prismaMock.conversation.findUnique.mockResolvedValue({
        id: 'convo-1',
        participants: [{ userId: 'other-user', role: 'CUSTOMER' }],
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
        participants: [{ userId: 'user-1', role: 'CUSTOMER' }],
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
        participants: [{ userId: 'other-user', role: 'CUSTOMER' }],
        messages: [],
        assignments: [],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'admin-id', ['ADMIN']);
      expect(result.id).toBe('convo-1');
    });

    it('customer participant receives no INTERNAL_NOTE messages and no assignments field', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
        messages: [
          { id: 'msg-1', type: 'TEXT', body: 'Hello', deletedAt: null },
          { id: 'msg-2', type: 'INTERNAL_NOTE', body: '[AI SUMMARY] ...' , deletedAt: null },
          { id: 'msg-3', type: 'AI_RESPONSE', body: 'AI response', deletedAt: null },
        ],
        assignments: [{ id: 'assign-1', conversationId: 'convo-1' }],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'customer-1', ['SEEKER']);

      // No INTERNAL_NOTE
      expect((result.messages as { type: string }[]).some((m) => m.type === 'INTERNAL_NOTE')).toBe(false);
      // assignments field stripped
      expect('assignments' in result).toBe(false);
      // participant rows (employee user ids / roles) stripped as well
      expect('participants' in result).toBe(false);
      // TEXT message is still present
      expect((result.messages as { id: string }[]).some((m) => m.id === 'msg-1')).toBe(true);
    });

    it('ADMIN viewer receives INTERNAL_NOTE messages', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [{ userId: 'other-user', role: 'CUSTOMER' }],
        messages: [
          { id: 'msg-1', type: 'TEXT', body: 'Hello', deletedAt: null },
          { id: 'msg-2', type: 'INTERNAL_NOTE', body: '[AI SUMMARY] ...', deletedAt: null },
        ],
        assignments: [],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'admin-id', ['ADMIN']);

      expect((result.messages as { type: string }[]).some((m) => m.type === 'INTERNAL_NOTE')).toBe(true);
      // Privileged viewers keep the participant rows they operate on.
      expect('participants' in result).toBe(true);
    });

    it('SUPER_ADMIN viewer receives INTERNAL_NOTE messages', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [],
        messages: [
          { id: 'msg-1', type: 'INTERNAL_NOTE', body: 'note', deletedAt: null },
        ],
        assignments: [],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'super-id', ['SUPER_ADMIN']);
      expect((result.messages as { type: string }[]).some((m) => m.type === 'INTERNAL_NOTE')).toBe(true);
    });

    it('derives assignedTo from the newest active assignment for privileged viewers', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [],
        messages: [],
        assignments: [
          {
            id: 'assign-1',
            conversationId: 'convo-1',
            unassignedAt: null,
            assignedAt: new Date('2024-01-02'),
            assignedTo: { id: 'emp-1', email: 'emp@example.com' },
          },
          {
            id: 'assign-2',
            conversationId: 'convo-1',
            unassignedAt: new Date('2024-01-01'),
            assignedAt: new Date('2024-01-01'),
            assignedTo: { id: 'emp-2', email: 'emp2@example.com' },
          },
        ],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'admin-id', ['ADMIN']) as { assignedTo: { id: string; email: string } | null };

      expect(result.assignedTo).toEqual({ id: 'emp-1', email: 'emp@example.com' });
    });

    it('assignedTo is null for privileged viewer when no active assignment exists', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [],
        messages: [],
        assignments: [
          {
            id: 'assign-1',
            unassignedAt: new Date('2024-01-01'),
            assignedAt: new Date('2024-01-01'),
            assignedTo: { id: 'emp-1', email: 'emp@example.com' },
          },
        ],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'admin-id', ['ADMIN']) as { assignedTo: null };
      expect(result.assignedTo).toBeNull();
    });

    it('customer does not receive assignedTo field', async () => {
      const fakeConvo = {
        id: 'convo-1',
        participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
        messages: [],
        assignments: [
          {
            id: 'assign-1',
            unassignedAt: null,
            assignedAt: new Date('2024-01-01'),
            assignedTo: { id: 'emp-1', email: 'emp@example.com' },
          },
        ],
      };
      prismaMock.conversation.findUnique.mockResolvedValue(fakeConvo);

      const result = await service.getConversation('convo-1', 'customer-1', ['SEEKER']);
      expect('assignedTo' in result).toBe(false);
      expect('assignments' in result).toBe(false);
    });
  });
});
