import { UnauthorizedException } from '@nestjs/common';
import { createHash } from 'crypto';
import { SessionGuard, OptionalSessionGuard, RequestUser } from '../common/session.guard';
import { signAccessToken } from '../common/jwt.util';
import { getEnv } from '../config/env';

type AnyRecord = Record<string, any>;

class FakePrisma {
  session = {
    findUnique: jest.fn() as unknown as jest.Mock,
    findFirst: jest.fn() as unknown as jest.Mock,
    update: jest.fn() as unknown as jest.Mock,
    create: jest.fn() as unknown as jest.Mock,
  };
  update: jest.Mock = jest.fn();
  create: jest.Mock = jest.fn();
  $transaction = async (ops: AnyRecord[]): Promise<AnyRecord[]> => Promise.all(ops);
}

function executionContext(req: AnyRecord) {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({ setCookie: jest.fn(), clearCookie: jest.fn() }),
    }),
    getHandler: () => undefined,
    getClass: () => undefined,
  } as never;
}

function makeUserRow() {
  return {
    id: 'user-1',
    role: 'SEEKER',
    roleAssignments: [{ role: 'HUNTER' }, { role: 'AGENT' }],
  };
}

function makeSessionRow(user: AnyRecord): AnyRecord {
  const now = new Date();
  return {
    id: 'sess-1',
    userId: user.id,
    revokedAt: null,
    expiresAt: new Date(now.getTime() + 60_000),
    absoluteExpiresAt: new Date(now.getTime() + 60_000),
    lastSeenAt: now,
    ipHash: 'ip',
    userAgentTrunc: 'ua',
    user,
  };
}

describe('SessionGuard', () => {
  let prisma: FakePrisma;
  let guard: SessionGuard;

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ??
      'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
    process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:9700';
    process.env.MEILISEARCH_MASTER_KEY = process.env.MEILISEARCH_MASTER_KEY ?? 'test_master_key';
    process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? 'test_session_secret_32_chars_min!!';
    getEnv();
  });

  beforeEach(() => {
    prisma = new FakePrisma();
    guard = new SessionGuard(prisma as never);
  });

  const tokenFor = (sessionRow: AnyRecord, secret = getEnv().SESSION_SECRET) =>
    signAccessToken(
      { sub: sessionRow.userId, sid: sessionRow.id, roles: [] },
      secret,
      900,
    );

  it('accepts a valid bearer access token and composes roles from User.role + assignments', async () => {
    const user = makeUserRow();
    const session = makeSessionRow(user);
    prisma.session.findUnique.mockResolvedValue(session);
    const token = tokenFor(session);
    // The service stores sha256(accessToken) in the refreshToken column.
    session.refreshToken = createHash('sha256').update(token).digest('hex');

    const req: AnyRecord = {
      headers: { authorization: `Bearer ${token}` },
      cookies: {},
    };
    await expect(guard.canActivate(executionContext(req))).resolves.toBe(true);
    expect(req.user).toEqual({
      userId: 'user-1',
      sessionId: 'sess-1',
      roles: ['SEEKER', 'HUNTER', 'AGENT'],
    } as RequestUser);
  });

  it('rejects tokens signed with the wrong secret and expired tokens', async () => {
    const session = makeSessionRow(makeUserRow());
    const badSignature = tokenFor(session, 'wrong_secret_' + 'x'.repeat(24));
    const req: AnyRecord = { headers: { authorization: `Bearer ${badSignature}` }, cookies: {} };
    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);

    const expired = signAccessToken(
      { sub: session.userId, sid: session.id, roles: [] },
      getEnv().SESSION_SECRET,
      -60,
    );
    const req2: AnyRecord = { headers: { authorization: `Bearer ${expired}` }, cookies: {} };
    await expect(guard.canActivate(executionContext(req2))).rejects.toThrow(UnauthorizedException);
    expect(prisma.session.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a superseded access token whose hash no longer matches the session row', async () => {
    const session = makeSessionRow(makeUserRow());
    prisma.session.findUnique.mockResolvedValue(session);
    const staleToken = tokenFor(session);
    session.refreshToken = 'sha256-of-newer-access-token';
    const req: AnyRecord = {
      headers: { authorization: `Bearer ${staleToken}` },
      cookies: {},
    };
    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(/superseded/);
  });

  it('rejects a revoked session even with a matching access token hash', async () => {
    const session = makeSessionRow(makeUserRow());
    session.revokedAt = new Date();
    prisma.session.findUnique.mockResolvedValue(session);
    const token = tokenFor(session);
    session.refreshToken = createHash('sha256').update(token).digest('hex');
    const req: AnyRecord = { headers: { authorization: `Bearer ${token}` }, cookies: {} };
    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects requests with no bearer token and no refresh cookie', async () => {
    const req: AnyRecord = { headers: {}, cookies: {} };
    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(
      'Authentication required',
    );
  });
});

describe('OptionalSessionGuard (Ellinea public endpoints)', () => {
  let prisma: FakePrisma;
  let guard: OptionalSessionGuard;

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ??
      'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
    process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:9700';
    process.env.MEILISEARCH_MASTER_KEY = process.env.MEILISEARCH_MASTER_KEY ?? 'test_master_key';
    process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? 'test_session_secret_32_chars_min!!';
    getEnv();
  });

  beforeEach(() => {
    prisma = new FakePrisma();
    guard = new OptionalSessionGuard(prisma as never);
  });

  const tokenFor = (sessionRow: AnyRecord, secret = getEnv().SESSION_SECRET) =>
    signAccessToken({ sub: sessionRow.userId, sid: sessionRow.id, roles: [] }, secret, 900);

  it('passes through anonymously with no bearer token and leaves req.user unset', async () => {
    const req: AnyRecord = { headers: {}, cookies: {} };
    await expect(guard.canActivate(executionContext(req))).resolves.toBe(true);
    expect(req.user).toBeUndefined();
    expect(prisma.session.findUnique).not.toHaveBeenCalled();
  });

  it('authenticates a valid access token and attaches the verified user', async () => {
    const user = makeUserRow();
    const session = makeSessionRow(user);
    prisma.session.findUnique.mockResolvedValue(session);
    const token = tokenFor(session);
    session.refreshToken = createHash('sha256').update(token).digest('hex');
    const req: AnyRecord = { headers: { authorization: `Bearer ${token}` }, cookies: {} };

    await expect(guard.canActivate(executionContext(req))).resolves.toBe(true);
    expect(req.user).toEqual({
      userId: 'user-1',
      sessionId: 'sess-1',
      roles: ['SEEKER', 'HUNTER', 'AGENT'],
    } as RequestUser);
  });

  it('rejects a forged token whose signature was tampered with', async () => {
    const session = makeSessionRow(makeUserRow());
    const token = tokenFor(session);
    const [header, body] = token.split('.');
    const forged = `${header}.${body}.b2dGAmwdSignatureTamperedSig`;
    const req: AnyRecord = { headers: { authorization: `Bearer ${forged}` }, cookies: {} };

    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);
    expect(req.user).toBeUndefined();
    expect(prisma.session.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a token signed with the wrong secret', async () => {
    const session = makeSessionRow(makeUserRow());
    const badSignature = tokenFor(session, 'wrong_secret_' + 'x'.repeat(24));
    const req: AnyRecord = { headers: { authorization: `Bearer ${badSignature}` }, cookies: {} };

    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);
    expect(prisma.session.findUnique).not.toHaveBeenCalled();
  });

  it('rejects an expired token', async () => {
    const session = makeSessionRow(makeUserRow());
    const expired = signAccessToken(
      { sub: session.userId, sid: session.id, roles: [] },
      getEnv().SESSION_SECRET,
      -60,
    );
    const req: AnyRecord = { headers: { authorization: `Bearer ${expired}` }, cookies: {} };

    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);
    expect(prisma.session.findUnique).not.toHaveBeenCalled();
  });

  it('rejects a valid-signature token whose session no longer exists', async () => {
    const session = makeSessionRow(makeUserRow());
    prisma.session.findUnique.mockResolvedValue(null);
    const token = tokenFor(session);
    const req: AnyRecord = { headers: { authorization: `Bearer ${token}` }, cookies: {} };

    await expect(guard.canActivate(executionContext(req))).rejects.toThrow(UnauthorizedException);
    expect(req.user).toBeUndefined();
  });
});
