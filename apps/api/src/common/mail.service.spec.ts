/**
 * Tests for MailService — Resend delivery resilience.
 *
 * Requirements verified:
 *  1. Successful delivery resolves without throwing.
 *  2. Resend returning an error object (non-null .error) logs a warning and
 *     does NOT throw.
 *  3. Resend throwing a network/SDK error logs a warning and does NOT throw.
 *  4. The stub path (no RESEND_API_KEY) logs without throwing.
 */

import { Logger } from '@nestjs/common';
import { MailService } from './mail.service';

// A minimal stand-in for the Resend SDK.
interface MockSendResult {
  data: { id: string } | null;
  error: { message: string } | null;
}

const mockEmailsSend = jest.fn<Promise<MockSendResult>, [unknown]>();

jest.mock('resend', () => ({
  Resend: jest.fn().mockImplementation(() => ({
    emails: { send: mockEmailsSend },
  })),
}));

describe('MailService', () => {
  let service: MailService;
  let warnSpy: jest.SpyInstance;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    // Provide a fake API key so the Resend client is instantiated.
    process.env.RESEND_API_KEY = 'test_api_key';
    service = new MailService();
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    delete process.env.RESEND_API_KEY;
    warnSpy.mockRestore();
    logSpy.mockRestore();
  });

  it('resolves without throwing on successful delivery', async () => {
    mockEmailsSend.mockResolvedValueOnce({ data: { id: 'msg_123' }, error: null });
    await expect(
      service.send({ to: 'user@example.com', subject: 'Test', text: 'Hello' }),
    ).resolves.toBeUndefined();
  });

  it('logs the message ID on successful delivery', async () => {
    mockEmailsSend.mockResolvedValueOnce({ data: { id: 'msg_abc' }, error: null });
    await service.send({ to: 'user@example.com', subject: 'Welcome', text: 'Body' });
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('msg_abc'));
  });

  it('does NOT throw when Resend returns an error object', async () => {
    mockEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { message: 'Invalid API key' },
    });
    await expect(
      service.send({ to: 'user@example.com', subject: 'Test', text: 'Body' }),
    ).resolves.toBeUndefined();
  });

  it('logs a warning when Resend returns an error object', async () => {
    mockEmailsSend.mockResolvedValueOnce({
      data: null,
      error: { message: 'rate limited' },
    });
    await service.send({ to: 'user@example.com', subject: 'RateLimit', text: 'Body' });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('rejected'));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('rate limited'));
  });

  it('does NOT throw when Resend throws a network error', async () => {
    mockEmailsSend.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await expect(
      service.send({ to: 'user@example.com', subject: 'Net', text: 'Body' }),
    ).resolves.toBeUndefined();
  });

  it('logs a warning when Resend throws a network error', async () => {
    mockEmailsSend.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    await service.send({ to: 'user@example.com', subject: 'NetFail', text: 'Body' });
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('failed'));
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('ECONNREFUSED'));
  });

  it('does not log sensitive tokens or email body in warning messages', async () => {
    mockEmailsSend.mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const sensitiveText = 'secret-token-value-xyz';
    await service.send({ to: 'user@example.com', subject: 'Reset', text: sensitiveText });
    for (const call of warnSpy.mock.calls.flat()) {
      expect(String(call)).not.toContain(sensitiveText);
    }
  });

  it('uses the stub path and logs without throwing when no API key is set', async () => {
    delete process.env.RESEND_API_KEY;
    const stubService = new MailService();
    await expect(
      stubService.send({ to: 'user@example.com', subject: 'Stub', text: 'Body' }),
    ).resolves.toBeUndefined();
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('[mail:stub]'));
  });

  it('sendVerificationEmail resolves without throwing on Resend failure', async () => {
    mockEmailsSend.mockRejectedValueOnce(new Error('timeout'));
    await expect(
      service.sendVerificationEmail('user@example.com', 'verify-token-123'),
    ).resolves.toBeUndefined();
  });

  it('sendPasswordResetEmail resolves without throwing on Resend failure', async () => {
    mockEmailsSend.mockRejectedValueOnce(new Error('timeout'));
    await expect(
      service.sendPasswordResetEmail('user@example.com', 'reset-token-456'),
    ).resolves.toBeUndefined();
  });
});
