import { MessageService } from './message.service';

const prismaMock = {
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
  });
});
