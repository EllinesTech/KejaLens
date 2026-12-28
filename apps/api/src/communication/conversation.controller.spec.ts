import { ForbiddenException } from '@nestjs/common';
import { ConversationController } from './conversation.controller';

// Minimal conversation shape returned by conversationService.getConversation
function fakeConversation(overrides: Record<string, unknown> = {}) {
  return {
    id: 'convo-1',
    channel: 'WEB_CHAT',
    participants: [{ userId: 'customer-1', role: 'CUSTOMER' }],
    messages: [],
    ...overrides,
  };
}

const conversationServiceMock = {
  createConversation: jest.fn(),
  listConversations: jest.fn(),
  getConversation: jest.fn(),
  assignConversation: jest.fn(),
  requestHandover: jest.fn(),
  closeConversation: jest.fn(),
  markRead: jest.fn(),
};

const messageServiceMock = {
  sendMessage: jest.fn(),
  listMessages: jest.fn(),
  getUnreadCount: jest.fn(),
};

const whatsappServiceMock = {
  sendOutboundForConversation: jest.fn(),
};

function makeController() {
  return new ConversationController(
    conversationServiceMock as never,
    messageServiceMock as never,
    whatsappServiceMock as never,
  );
}

function fakeReq(userId: string, roles: string[]) {
  return { user: { userId, roles } } as never;
}

describe('ConversationController', () => {
  let controller: ConversationController;

  beforeEach(() => {
    controller = makeController();
    jest.clearAllMocks();
  });

  describe('POST /conversations/:id/messages', () => {
    it('customer role posting INTERNAL_NOTE rejects with ForbiddenException and never reaches messageService.sendMessage', async () => {
      // getConversation returns a customer-only conversation
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'customer-1', role: 'CUSTOMER' }] }),
      );

      await expect(
        controller.sendMessage(
          'convo-1',
          { type: 'INTERNAL_NOTE', body: 'secret note' },
          fakeReq('customer-1', ['SEEKER']),
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(messageServiceMock.sendMessage).not.toHaveBeenCalled();
    });

    it('customer role posting SYSTEM rejects with ForbiddenException', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'customer-1', role: 'CUSTOMER' }] }),
      );

      await expect(
        controller.sendMessage(
          'convo-1',
          { type: 'SYSTEM', body: 'sys' },
          fakeReq('customer-1', ['SEEKER']),
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(messageServiceMock.sendMessage).not.toHaveBeenCalled();
    });

    it('customer role posting AI_RESPONSE rejects with ForbiddenException', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'customer-1', role: 'CUSTOMER' }] }),
      );

      await expect(
        controller.sendMessage(
          'convo-1',
          { type: 'AI_RESPONSE', body: 'ai' },
          fakeReq('customer-1', ['SEEKER']),
        ),
      ).rejects.toThrow(ForbiddenException);

      expect(messageServiceMock.sendMessage).not.toHaveBeenCalled();
    });

    it('EMPLOYEE role posting INTERNAL_NOTE succeeds', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'emp-1', role: 'EMPLOYEE' }] }),
      );
      messageServiceMock.sendMessage.mockResolvedValue({ id: 'msg-new' });

      const result = await controller.sendMessage(
        'convo-1',
        { type: 'INTERNAL_NOTE', body: 'emp note' },
        fakeReq('emp-1', ['EMPLOYEE']),
      );

      expect(messageServiceMock.sendMessage).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ id: 'msg-new' });
    });

    it('ADMIN role posting INTERNAL_NOTE succeeds', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [] }),
      );
      messageServiceMock.sendMessage.mockResolvedValue({ id: 'msg-admin' });

      const result = await controller.sendMessage(
        'convo-1',
        { type: 'INTERNAL_NOTE', body: 'admin note' },
        fakeReq('admin-1', ['ADMIN']),
      );

      expect(messageServiceMock.sendMessage).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ id: 'msg-admin' });
    });

    it('SUPER_ADMIN role posting INTERNAL_NOTE succeeds', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [] }),
      );
      messageServiceMock.sendMessage.mockResolvedValue({ id: 'msg-super' });

      await controller.sendMessage(
        'convo-1',
        { type: 'INTERNAL_NOTE', body: 'super note' },
        fakeReq('super-1', ['SUPER_ADMIN']),
      );

      expect(messageServiceMock.sendMessage).toHaveBeenCalledTimes(1);
    });

    it('customer posting TEXT type succeeds and calls messageService.sendMessage', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'customer-1', role: 'CUSTOMER' }] }),
      );
      messageServiceMock.sendMessage.mockResolvedValue({ id: 'msg-text' });

      const result = await controller.sendMessage(
        'convo-1',
        { type: 'TEXT', body: 'Hello' },
        fakeReq('customer-1', ['SEEKER']),
      );

      expect(messageServiceMock.sendMessage).toHaveBeenCalledTimes(1);
      expect(result).toEqual({ id: 'msg-text' });
    });

    it('passes requester identity into messageService.sendMessage', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(
        fakeConversation({ participants: [{ userId: 'emp-1', role: 'EMPLOYEE' }] }),
      );
      messageServiceMock.sendMessage.mockResolvedValue({ id: 'msg-x' });

      await controller.sendMessage(
        'convo-1',
        { type: 'TEXT', body: 'hi' },
        fakeReq('emp-1', ['EMPLOYEE']),
      );

      const [, senderId, , , , reqId, reqRoles] = messageServiceMock.sendMessage.mock.calls[0];
      expect(senderId).toBe('emp-1');
      expect(reqId).toBe('emp-1');
      expect(reqRoles).toEqual(['EMPLOYEE']);
    });
  });

  describe('GET /conversations/:id/messages', () => {
    it('passes requester identity into messageService.listMessages', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(fakeConversation());
      messageServiceMock.listMessages.mockResolvedValue([]);

      await controller.listMessages('convo-1', fakeReq('customer-1', ['SEEKER']), undefined);

      expect(messageServiceMock.listMessages).toHaveBeenCalledWith(
        'convo-1',
        undefined,
        undefined,
        'customer-1',
        ['SEEKER'],
      );
    });

    it('passes cursor when provided', async () => {
      conversationServiceMock.getConversation.mockResolvedValue(fakeConversation());
      messageServiceMock.listMessages.mockResolvedValue([]);

      await controller.listMessages('convo-1', fakeReq('admin-1', ['ADMIN']), 'cursor-abc');

      expect(messageServiceMock.listMessages).toHaveBeenCalledWith(
        'convo-1',
        'cursor-abc',
        undefined,
        'admin-1',
        ['ADMIN'],
      );
    });

    it('returns whatever messageService.listMessages returns', async () => {
      const msgs = [{ id: 'msg-1' }];
      conversationServiceMock.getConversation.mockResolvedValue(fakeConversation());
      messageServiceMock.listMessages.mockResolvedValue(msgs);

      const result = await controller.listMessages('convo-1', fakeReq('customer-1', ['SEEKER']), undefined);
      expect(result).toEqual(msgs);
    });
  });
});
