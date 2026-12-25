import { ConflictException, HttpException, UnauthorizedException } from '@nestjs/common';
import { authenticator } from 'otplib';
import { AuthService } from './auth.service';
import { AuditService } from '../common/audit.service';
import { verifyAccessToken } from '../common/jwt.util';
import { sha256 } from '../common/session.guard';
import { getEnv } from '../config/env';

/* ---------------------------------------------------------------------------
 * In-memory Prisma fake: covers exactly the delegates AuthService touches.
 * Real argon2 hashing, real AES-GCM TOTP encryption, real JWT signing.
 * Only the email dispatch adapter is mocked (TODO-provider stub in prod code).
 * ------------------------------------------------------------------------- */

type AnyRecord = Record<string, any>;

function matches(where: AnyRecord, row: AnyRecord): boolean {
  return Object.entries(where).every(([key, condition]) => {
    if (condition && typeof condition === 'object' && 'equals' in (condition as AnyRecord)) {
      return row[key] === (condition as AnyRecord).equals;
    }
    if (key === 'expiresAt' || key === 'absoluteExpiresAt') {
      const gt = (condition as AnyRecord).gt as Date | undefined;
      return gt ? row[key] > gt : true;
    }
    if (key === 'createdAt') {
      const gte = (condition as AnyRecord).gte as Date | undefined;
      return gte ? row[key] >= gte : true;
    }
    return row[key] === condition;
  });
}

class FakePrisma {
  users = new Map<string, AnyRecord>();
  roleAssignments: AnyRecord[] = [];
  otps = new Map<string, AnyRecord>();
  sessions = new Map<string, AnyRecord>();
  auditEvents: AnyRecord[] = [];
  private seq = 0;

  private nextId(prefix: string): string {
    this.seq += 1;
    return `${prefix}${this.seq}`;
  }

  user = {
    findUnique: async ({ where }: AnyRecord) => {
      const found = where.email
        ? [...this.users.values()].find((u) => u.email === where.email)
        : where.emailVerifyTokenHash
          ? [...this.users.values()].find((u) => u.emailVerifyTokenHash === where.emailVerifyTokenHash)
          : this.users.get(where.id);
      if (!found) return null;
      return {
        ...found,
        roleAssignments: this.roleAssignments.filter((a) => a.userId === found.id),
      };
    },
    findFirst: async ({ where }: AnyRecord) => {
      const found = [...this.users.values()].find((u) => {
        return Object.entries(where).every(([k, v]) => u[k] === v);
      });
      if (!found) return null;
      return { ...found, roleAssignments: this.roleAssignments.filter((a) => a.userId === found.id) };
    },
    findUniqueOrThrow: async ({ where }: AnyRecord) => {
      const found = this.users.get(where.id);
      if (!found) throw new Error('not found');
      return found;
    },
    create: async ({ data }: AnyRecord) => {
      const user = {
        id: this.nextId('u'),
        roleAssignments: [],
        preferencesJson: '{}',
        failedLogins: 0,
        lockedUntil: null,
        mfaEnabled: false,
        totpSecretEncrypted: null,
        emailVerifiedAt: null,
        ...data,
      };
      this.users.set(user.id, user);
      return user;
    },
    update: async ({ where, data }: AnyRecord) => {
      const user = this.users.get(where.id);
      if (!user) throw new Error('user not found');
      Object.assign(user, data);
      return user;
    },
  };

  userRoleAssignment = {
    createMany: async ({ data }: AnyRecord) => {
      for (const row of data) {
        const duplicate = this.roleAssignments.some(
          (a) => a.userId === row.userId && a.role === row.role,
        );
        if (!duplicate) this.roleAssignments.push({ id: this.nextId('ra'), ...row });
      }
      return { count: data.length };
    },
    deleteMany: async ({ where }: AnyRecord) => {
      const before = this.roleAssignments.length;
      this.roleAssignments = this.roleAssignments.filter(
        (a) => !(a.userId === where.userId && (where.role as AnyRecord)?.in?.includes(a.role)),
      );
      return { count: before - this.roleAssignments.length };
    },
  };

  otpCode = {
    create: async ({ data }: AnyRecord) => {
      const otp = { id: this.nextId('otp'), ...data };
      this.otps.set(otp.id, otp);
      return otp;
    },
    findFirst: async ({ where }: AnyRecord) => {
      const rows = [...this.otps.values()].filter((row) => {
        for (const [key, value] of Object.entries(where)) {
          if (key === 'consumedAt' && value === null) {
            if (row.consumedAt !== null && row.consumedAt !== undefined) return false;
            continue;
          }
          if (key === 'expiresAt') {
            if (!(row.expiresAt > (value as AnyRecord).gt)) return false;
            continue;
          }
          if (row[key] !== value) return false;
        }
        return true;
      });
      return rows[0] ?? null;
    },
    update: async ({ where, data }: AnyRecord) => {
      const otp = this.otps.get(where.id);
      if (otp) Object.assign(otp, data);
      return otp;
    },
    updateMany: async ({ where, data }: AnyRecord) => {
      let count = 0;
      for (const otp of this.otps.values()) {
        const matchesWhere = Object.entries(where).every(([key, value]) => {
          if (key === 'consumedAt' && value === null) return otp.consumedAt == null;
          return otp[key] === value;
        });
        if (matchesWhere) {
          Object.assign(otp, data);
          count += 1;
        }
      }
      return { count };
    },
  };

  session = {
    create: async ({ data, select }: AnyRecord) => {
      const session = {
        id: this.nextId('s'),
        revokedAt: null,
        rotatedAt: null,
        lastSeenAt: null,
        deviceInfo: null,
        ipAddress: null,
        ...data,
      };
      this.sessions.set(session.id, session);
      return select ? { id: session.id } : session;
    },
    findFirst: async ({ where }: AnyRecord) => {
      const rows = [...this.sessions.values()].filter((row) => matches(where, row));
      return rows[0] ?? null;
    },
    findUnique: async ({ where, include }: AnyRecord) => {
      const session = this.sessions.get(where.id) ?? null;
      if (!session) return null;
      if (include?.user) {
        const user = this.users.get(session.userId);
        return {
          ...session,
          user: user
            ? {
                ...user,
                roleAssignments: this.roleAssignments.filter((a) => a.userId === user.id),
              }
            : null,
        };
      }
      return session ? { ...session } : null;
    },
    findMany: async ({ where, orderBy, select }: AnyRecord) => {
      void orderBy;
      let rows = [...this.sessions.values()].filter((row) => matches(where ?? {}, row));
      if (select) {
        rows = rows.map((row) => {
          const projected: AnyRecord = {};
          for (const key of Object.keys(select)) projected[key] = row[key];
          return projected;
        });
      }
      return rows;
    },
    update: async ({ where, data }: AnyRecord) => {
      const session = this.sessions.get(where.id);
      if (session) Object.assign(session, data);
      return session;
    },
    updateMany: async ({ where, data }: AnyRecord) => {
      let count = 0;
      for (const session of this.sessions.values()) {
        const ok = Object.entries(where).every(([key, value]) => {
          if (value && typeof value === 'object' && !Array.isArray(value) && !(value as AnyRecord).in) {
            // e.g. revokedAt: null
            const cond = value as AnyRecord;
            const expected = Object.prototype.hasOwnProperty.call(cond, 'equals')
              ? cond.equals
              : value;
            return session[key] === expected;
          }
          return session[key] === value;
        });
        if (ok) {
          Object.assign(session, data);
          count += 1;
        }
      }
      return { count };
    },
  };

  auditEvent = {
    create: async ({ data }: AnyRecord) => {
      const event = { id: this.nextId('evt'), ...data };
      this.auditEvents.push(event);
      return event;
    },
  };

  $transaction = async (ops: AnyRecord[]): Promise<AnyRecord[]> => Promise.all(ops);
}

function makeMailMock() {
  return {
    send: jest.fn(),
    sendVerificationEmail: jest.fn(),
    sendPasswordResetEmail: jest.fn(),
    sendSecurityAlertEmail: jest.fn(),
    sendAccountLockAlertEmail: jest.fn(),
    sendMfaEnforcedEmail: jest.fn(),
  };
}

const STRONG_PASSWORD = 'Correct-Horse9!';
const OTHER_STRONG_PASSWORD = 'Another-Battery7#';

function loginInput(prisma: FakePrisma, overrides: AnyRecord = {}) {
  const user = [...prisma.users.values()][0];
  return {
    email: user.email,
    password: STRONG_PASSWORD,
    ipHash: 'ip-hash-a',
    userAgent: 'Jest/1.0 (test)',
    ...overrides,
  };
}

describe('AuthService auth lifecycle', () => {
  let prisma: FakePrisma;
  let auth: AuthService;
  let mail: ReturnType<typeof makeMailMock>;

  beforeAll(() => {
    process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
    process.env.DATABASE_URL =
      process.env.DATABASE_URL ??
      'postgresql://kejalens:kejalens_dev_only@localhost:5432/kejalens';
    process.env.MEILISEARCH_HOST = process.env.MEILISEARCH_HOST ?? 'http://localhost:9700';
    process.env.MEILISEARCH_MASTER_KEY = process.env.MEILISEARCH_MASTER_KEY ?? 'test_master_key';
    process.env.SESSION_SECRET = process.env.SESSION_SECRET ?? 'test_session_secret_32_chars_min!!';
    process.env.DOCUMENT_ENCRYPTION_KEY =
      process.env.DOCUMENT_ENCRYPTION_KEY ??
      '0000000000000000000000000000000000000000000000000000000000000000';
    getEnv();
  });

  beforeEach(() => {
    prisma = new FakePrisma();
    mail = makeMailMock();
    auth = new AuthService(
      prisma as never,
      new AuditService(prisma as never),
      mail as never,
    );
    jest.clearAllMocks();
  });

  const registerDefaultUser = async (overrides: AnyRecord = {}) =>
    auth.register({
      email: 'jane@example.com',
      password: STRONG_PASSWORD,
      fullName: 'Jane Mwangi',
      requestedRoles: ['SEEKER'],
      ...overrides,
    });

  it('registers with SEEKER default role, hashed verification token, mail dispatch and audit', async () => {
    const result = await registerDefaultUser();
    expect(result.devVerificationToken).toBeTruthy();

    const user = [...prisma.users.values()][0];
    expect(user.status).toBe('PENDING');
    expect(user.role).toBe('SEEKER');
    expect(user.passwordHash).not.toContain(STRONG_PASSWORD);

    const assignments = prisma.roleAssignments.filter((a) => a.userId === user.id);
    expect(assignments.map((a) => a.role)).toEqual(['HUNTER']);

    const otp = [...prisma.otps.values()][0];
    expect(otp.codeHash).toBe(sha256(result.devVerificationToken!));
    expect(otp.purpose).toBe('EMAIL_VERIFY');
    expect(otp.expiresAt.getTime()).toBeGreaterThan(Date.now());

    expect(mail.sendVerificationEmail).toHaveBeenCalledTimes(1);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.register')).toBe(true);
  });

  it('maps selectable roles but never grants ADMIN from a request body', async () => {
    await registerDefaultUser({ requestedRoles: ['AGENT', 'ADMIN', 'SUPER_ADMIN'] });
    const user = [...prisma.users.values()][0];
    expect(user.role).toBe('AGENT');
    const roles = prisma.roleAssignments.filter((a) => a.userId === user.id).map((a) => a.role);
    expect(roles).toContain('AGENT');
    expect(roles).not.toContain('ADMIN');
    expect(user.role).not.toBe('ADMIN');
  });

  it('verifies email once; a reused token and an unknown token both fail clearly', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);
    const user = [...prisma.users.values()][0];
    expect(user.status).toBe('ACTIVE');
    expect(user.emailVerifiedAt).toBeInstanceOf(Date);

    await expect(auth.verifyEmail(devVerificationToken!)).rejects.toThrow(
      /expired or already used/,
    );
    await expect(auth.verifyEmail('nope')).rejects.toThrow(UnauthorizedException);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.email_verified')).toBe(true);
  });

  it('resend-verification invalidates prior tokens and issues a fresh one', async () => {
    const first = await registerDefaultUser();
    // Backdate emailVerifyLastSentAt so the 60-second rate limit is not triggered.
    const user = [...prisma.users.values()][0];
    user.emailVerifyLastSentAt = new Date(Date.now() - 61_000);
    await auth.resendVerification('jane@example.com');
    const secondToken = mail.sendVerificationEmail.mock.calls[1][1];
    expect(secondToken).toBeTruthy();
    expect(secondToken).not.toBe(first.devVerificationToken);
    // The old token's OtpCode is now consumed; the service throws BadRequestException
    // (TOKEN_EXPIRED) rather than UnauthorizedException (completely unknown token).
    await expect(auth.verifyEmail(first.devVerificationToken!)).rejects.toThrow(HttpException);
    await auth.verifyEmail(secondToken);
    expect([...prisma.users.values()][0].status).toBe('ACTIVE');
  });

  it('runs the full happy path: verify → login → refresh → logout', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);

    const login = await auth.login(loginInput(prisma));
    expect(login.accessToken).toBeTruthy();
    expect(login.refreshToken).toBeTruthy();
    expect(login.roles).toEqual(expect.arrayContaining(['SEEKER', 'HUNTER']));
    expect(login.emailVerified).toBe(true);

    const payload = verifyAccessToken(login.accessToken, getEnv().SESSION_SECRET);
    expect(payload?.sub).toBe(login.userId);
    expect(payload?.sid).toBe(login.sessionId);
    expect(payload!.exp * 1000).toBeLessThanOrEqual(Date.now() + 15 * 60 * 1000);

    const session = prisma.sessions.get(login.sessionId)!;
    expect(session.tokenHash).toBe(sha256(login.refreshToken));
    expect(session.refreshToken).toBe(sha256(login.accessToken));
    expect(session.revokedAt).toBeNull();

    // Refresh rotates both tokens while keeping the same session row alive.
    const refreshed = await auth.refresh({
      refreshToken: login.refreshToken,
      ipHash: 'ip-hash-a',
      userAgent: 'Jest/1.0 (test)',
    });
    expect(refreshed.sessionId).toBe(login.sessionId);
    expect(refreshed.refreshToken).not.toBe(login.refreshToken);
    expect(prisma.sessions.get(login.sessionId)!.tokenHash).toBe(
      sha256(refreshed.refreshToken),
    );
    expect(prisma.sessions.get(login.sessionId)!.revokedAt).toBeNull();
    await expect(
      auth.refresh({ refreshToken: login.refreshToken }),
    ).rejects.toThrow(UnauthorizedException);

    // The pre-rotation access token is superseded; the new one is tracked.
    expect(prisma.sessions.get(login.sessionId)!.refreshToken).toBe(
      sha256(refreshed.accessToken),
    );

    await auth.logout({
      refreshToken: refreshed.refreshToken,
      accessToken: refreshed.accessToken,
      userId: login.userId,
    });
    expect(prisma.sessions.get(login.sessionId)!.revokedAt).toBeInstanceOf(Date);
    await expect(
      auth.refresh({ refreshToken: refreshed.refreshToken }),
    ).rejects.toThrow(UnauthorizedException);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.login')).toBe(true);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.logout')).toBe(true);
  });

  it('suspends login for suspended accounts and reports unverified email', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    const unverifiedLogin = await auth.login(loginInput(prisma));
    expect(unverifiedLogin.emailVerified).toBe(false);

    await auth.verifyEmail(devVerificationToken!);
    const user = [...prisma.users.values()][0];
    user.status = 'SUSPENDED';
    await expect(auth.login(loginInput(prisma))).rejects.toThrow(/suspended/i);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.login_rejected_status')).toBe(true);
  });

  it('lists and revokes sessions, enforcing ownership', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);
    const login = await auth.login(loginInput(prisma));

    const sessions = await auth.listSessions(login.userId);
    expect(sessions).toHaveLength(1);
    expect(sessions[0].device).toContain('Jest/1.0');
    expect(sessions[0].ipHint).toBe('ip-hash-a'.slice(0, 8));

    expect(await auth.revokeSession('someone-else', login.sessionId)).toBe(false);
    expect(await auth.revokeSession(login.userId, login.sessionId)).toBe(true);
    expect(prisma.sessions.get(login.sessionId)!.revokedAt).toBeInstanceOf(Date);
    expect(await auth.listSessions(login.userId)).toHaveLength(0);
  });

  it('locks the account after 5 failed logins with 429 + holder notification, then resets', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);

    for (let i = 1; i <= 5; i += 1) {
      await expect(
        auth.login(loginInput(prisma, { password: 'Wrong-Pass1!' })),
      ).rejects.toThrow(UnauthorizedException);
    }
    const user = [...prisma.users.values()][0];
    expect(user.failedLogins).toBe(5);
    expect(user.lockedUntil).toBeInstanceOf(Date);
    expect(mail.sendAccountLockAlertEmail).toHaveBeenCalledTimes(1);

    await expect(auth.login(loginInput(prisma))).rejects.toThrow(HttpException);
    try {
      await auth.login(loginInput(prisma));
      throw new Error('expected 429');
    } catch (err) {
      expect((err as HttpException).getStatus()).toBe(429);
    }

    // A correct password after the window clears restores access.
    user.lockedUntil = new Date(Date.now() - 60 * 1000);
    const recovered = await auth.login(loginInput(prisma));
    expect(recovered.accessToken).toBeTruthy();
    expect([...prisma.users.values()][0].failedLogins).toBe(0);
  });

  it('completes the forgot/reset password flow and revokes all sessions', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);
    const login = await auth.login(loginInput(prisma));

    const reset = await auth.forgotPassword('jane@example.com');
    expect(reset.devResetToken).toBeTruthy();
    expect(mail.sendPasswordResetEmail).toHaveBeenCalledTimes(1);
    expect(
      [...prisma.otps.values()].some(
        (o) => o.purpose === 'PASSWORD_RESET' && o.codeHash === sha256(reset.devResetToken!),
      ),
    ).toBe(true);

    await auth.resetPassword(reset.devResetToken!, OTHER_STRONG_PASSWORD);
    const user = [...prisma.users.values()][0];
    expect(await auth.verifyPassword(user.passwordHash, OTHER_STRONG_PASSWORD)).toBe(true);
    expect(await auth.verifyPassword(user.passwordHash, STRONG_PASSWORD)).toBe(false);
    await expect(auth.resetPassword(reset.devResetToken!, OTHER_STRONG_PASSWORD)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(prisma.sessions.get(login.sessionId)!.revokedAt).toBeInstanceOf(Date);

    const relogin = await auth.login(loginInput(prisma, { password: OTHER_STRONG_PASSWORD }));
    expect(relogin.accessToken).toBeTruthy();
    await expect(
      auth.login(loginInput(prisma, { password: STRONG_PASSWORD })),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('enrols MFA, challenges login, and accepts a valid TOTP code', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);
    const login = await auth.login(loginInput(prisma));

    const enrollment = await auth.enrollMfa(login.userId);
    expect(enrollment.secret.length).toBeGreaterThanOrEqual(16);
    expect(enrollment.otpauthUrl).toContain('otpauth://totp/KejaLens');

    const challenge = await auth.login(loginInput(prisma));
    expect(challenge.nextStep).toBe('TOTP_REQUIRED');
    expect(challenge.accessToken).toBe('');

    const code = authenticator.generate(enrollment.secret);
    const totpLogin = await auth.login(loginInput(prisma, { totpCode: code }));
    expect(totpLogin.accessToken).toBeTruthy();
    await expect(
      auth.login(loginInput(prisma, { totpCode: '000000' })),
    ).rejects.toThrow(/Invalid TOTP code/);

    await auth.verifyMfa(login.userId, authenticator.generate(enrollment.secret));
    expect([...prisma.users.values()][0].mfaEnabled).toBe(true);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.mfa_enabled')).toBe(true);
  });

  it('admin MFA enforcement blocks un-enrolled users at next login', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);
    const user = [...prisma.users.values()][0];

    await auth.enforceMfaForUser('admin-1', user.id);
    expect(mail.sendMfaEnforcedEmail).toHaveBeenCalledTimes(1);
    expect(JSON.parse(user.preferencesJson).mfaEnforced).toBe(true);

    const blocked = await auth.login(loginInput(prisma));
    expect(blocked.nextStep).toBe('MFA_ENROLL_REQUIRED');
    expect(blocked.accessToken).toBe('');
  });

  it('flags suspicious logins from a new device, but not repeat sign-ins', async () => {
    const { devVerificationToken } = await registerDefaultUser();
    await auth.verifyEmail(devVerificationToken!);

    await auth.login(loginInput(prisma));
    expect(mail.sendSecurityAlertEmail).not.toHaveBeenCalled();

    const suspicious = await auth.login(
      loginInput(prisma, { userAgent: 'Unknown/9.9 (new device)', ipHash: 'ip-hash-b' }),
    );
    expect(suspicious.accessToken).toBeTruthy();
    expect(mail.sendSecurityAlertEmail).toHaveBeenCalledTimes(1);
    expect(prisma.auditEvents.some((e) => e.action === 'auth.login_suspicious')).toBe(true);
  });

  it('does not disclose whether an email exists on forgot/resend and never re-leaks register tokens', async () => {
    await registerDefaultUser();
    await expect(
      auth.register({
        email: 'jane@example.com',
        password: STRONG_PASSWORD,
        fullName: 'Jane again',
      }),
    ).rejects.toThrow(ConflictException);
    expect(await auth.forgotPassword('ghost@example.com')).toEqual({});
    await expect(auth.resendVerification('ghost@example.com')).resolves.toBeUndefined();
    expect(mail.sendPasswordResetEmail).not.toHaveBeenCalled();
    expect(mail.sendVerificationEmail).toHaveBeenCalledTimes(1);
  });
});
