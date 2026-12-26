import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';
import { hash as bcryptHash, compare as bcryptCompare } from 'bcryptjs';
import { authenticator } from 'otplib';
import { PrismaService } from '../database/prisma.service';
import { AuditService } from '../common/audit.service';
import { MailService } from '../common/mail.service';
import { getEnv } from '../config/env';
import { signAccessToken } from '../common/jwt.util';
import { sha256 } from '../common/session.guard';
import { SELECTABLE_USER_ROLES, SelectableUserRole } from './auth.dto';
import { NotificationService } from '../notifications/notification.service';

const ARGON2_OPTIONS = {
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
};

const BCRYPT_ROUNDS = 10;
const FAILED_LOGIN_LOCK_THRESHOLD = 5;
const LOCK_WINDOW_MS = 15 * 60 * 1000;
const EMAIL_VERIFY_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_RATE_LIMIT_MS = 60 * 1000; // once per 60 s
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const OTP_NUMERIC_TTL_MS = 10 * 60 * 1000;
const SUSPICIOUS_SESSION_LOOKBACK_MS = 30 * 24 * 60 * 60 * 1000;

type SelectableRole = (typeof SELECTABLE_USER_ROLES)[number];

/** UserRole -> legacy marketplace Role assignment kept for role guards. */
const USER_ROLE_TO_LEGACY_ROLE: Partial<Record<SelectableRole, string>> = {
  SEEKER: 'HUNTER',
  OWNER: 'OWNER',
  AGENT: 'AGENT',
};

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateToken(): string {
  return randomBytes(32).toString('hex');
}

function generateNumericCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function readPreferences(raw: string | null | undefined): Record<string, unknown> {
  try {
    const parsed = JSON.parse(raw ?? '{}');
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly mail: MailService,
    private readonly notifications: NotificationService,
  ) {}

  async hashPassword(password: string): Promise<string> {
    // Legacy: argon2 used for existing hashes; new registrations use bcrypt (see hashPasswordBcrypt).
    return argon2Hash(password, ARGON2_OPTIONS);
  }

  async hashPasswordBcrypt(password: string): Promise<string> {
    return bcryptHash(password, BCRYPT_ROUNDS);
  }

  async verifyPassword(hash: string, password: string): Promise<boolean> {
    // Try bcrypt first (new registrations), fall back to argon2 for existing hashes.
    if (hash.startsWith('$2') || hash.startsWith('$2b') || hash.startsWith('$2a')) {
      return bcryptCompare(password, hash);
    }
    return argon2Verify(hash, password);
  }

  hashTokenValue(token: string): string {
    return hashToken(token);
  }

  generateTokenValue(): string {
    return generateToken();
  }

  encryptTotp(secret: string): string {
    const env = getEnv();
    const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', keyBuf, iv);
    const encrypted = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, tag, encrypted]).toString('base64');
  }

  decryptTotp(encrypted: string): string {
    const env = getEnv();
    const keyBuf = Buffer.from(env.DOCUMENT_ENCRYPTION_KEY, 'hex');
    const buf = Buffer.from(encrypted, 'base64');
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const data = buf.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', keyBuf, iv);
    decipher.setAuthTag(tag);
    return decipher.update(data).toString('utf8') + decipher.final('utf8');
  }

  private accessTokenTtlSeconds(): number {
    return getEnv().ACCESS_TOKEN_TTL_MINUTES * 60;
  }

  private refreshExpiry(now: Date): Date {
    return new Date(now.getTime() + getEnv().REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  }

  private absoluteExpiry(now: Date): Date {
    return new Date(now.getTime() + getEnv().REFRESH_ABSOLUTE_TTL_DAYS * 24 * 60 * 60 * 1000);
  }

  // --- Registration & email verification -------------------------------------

  async register(input: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    role?: string;
    termsAccepted?: boolean;
    privacyAccepted?: boolean;
    marketingConsent?: boolean;
    requestedRoles?: string[];
    ipAddress?: string;
  }): Promise<{ userId?: string; devVerificationToken?: string; enumSafe: true }> {
    // Validate consent (server-side guard in addition to DTO validation)
    if (input.termsAccepted === false) {
      throw new BadRequestException('termsAccepted must be true');
    }
    if (input.privacyAccepted === false) {
      throw new BadRequestException('privacyAccepted must be true');
    }

    // Determine primary role — drop any privileged escalation attempt
    const PRIVILEGED = new Set(['ADMIN', 'SUPER_ADMIN']);
    const candidateRole: string =
      input.role && !PRIVILEGED.has(input.role) && (SELECTABLE_USER_ROLES as readonly string[]).includes(input.role)
        ? input.role
        : (input.requestedRoles ?? []).find(
            (r) => !PRIVILEGED.has(r) && (SELECTABLE_USER_ROLES as readonly string[]).includes(r),
          ) ?? 'SEEKER';
    const primaryRole = candidateRole as SelectableRole;

    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    // Task 2.1: hash password with bcrypt (10 rounds) as required.
    const passwordHash = await this.hashPasswordBcrypt(input.password);

    // Task 2.1: generate 32-byte token; store SHA-256 hash on User.
    const verificationToken = generateToken();
    const tokenHash = hashToken(verificationToken);
    const tokenExpiry = new Date(Date.now() + EMAIL_VERIFY_TOKEN_TTL_MS);
    const now = new Date();

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        status: 'PENDING',
        role: primaryRole,
        ...(input.marketingConsent ? { marketingConsentAt: now } : {}),
        // Store the SHA-256 hash of the verification token and its expiry on the User row.
        emailVerifyTokenHash: tokenHash,
        emailVerifyTokenExpiresAt: tokenExpiry,
        emailVerifyLastSentAt: now,
        // Task 19.3: Record terms version and acceptance timestamp at registration.
        termsVersion: '1.0',
        termsAcceptedAt: now,
      },
    });

    // Also create legacy OtpCode row (keeps existing verify-email flow working).
    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose: 'EMAIL_VERIFY',
        kind: 'TOKEN',
        codeHash: tokenHash,
        expiresAt: tokenExpiry,
      },
    });

    const legacyRoles = [
      'HUNTER',
      ...([primaryRole] as SelectableRole[])
        .map((role) => USER_ROLE_TO_LEGACY_ROLE[role])
        .filter((r): r is string => !!r),
    ];
    const uniqueLegacyRoles = [...new Set(legacyRoles)];
    await this.prisma.userRoleAssignment.createMany({
      data: uniqueLegacyRoles.map((role) => ({ userId: user.id, role: role as never })),
      skipDuplicates: true,
    });

    // Task 2.1: dispatch verification email via NotificationService stub.
    await this.mail.sendVerificationEmail(user.email, verificationToken);

    // Task 14.4 — REGISTRATION and EMAIL_VERIFICATION via NotificationService
    await this.notifications.dispatch({
      userId: user.id,
      event: 'REGISTRATION',
      subject: 'Welcome to KejaLens',
      body: `Welcome to KejaLens! Your account has been created. Please verify your email to get started.`,
      data: { role: primaryRole },
    });
    await this.notifications.dispatch({
      userId: user.id,
      event: 'EMAIL_VERIFICATION',
      subject: 'Verify your KejaLens email',
      body: `Please verify your email address to activate your KejaLens account.`,
      data: { role: primaryRole },
    });

    // Task 2.1: create AuditEvent row.
    await this.audit.log({
      actorUserId: user.id,
      actorRole: primaryRole,
      action: 'user.register',
      entityType: 'User',
      entityId: user.id,
      ipHash: input.ipAddress,
      detailJson: JSON.stringify({ role: primaryRole }),
    });

    const result: { userId: string; enumSafe: true; devVerificationToken?: string } = {
      userId: user.id,
      enumSafe: true,
    };
    if (getEnv().NODE_ENV !== 'production') {
      result.devVerificationToken = verificationToken;
    }
    return result;
  }

  async resendVerification(email: string, ipAddress?: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Enumeration-safe: silently succeed for unknown/already-verified accounts.
    if (!user || user.emailVerifiedAt || user.status !== 'PENDING') {
      return;
    }

    // Task 2.2: rate-limit to once per 60 s via emailVerifyLastSentAt on User.
    const now = new Date();
    if (user.emailVerifyLastSentAt) {
      const msSinceLast = now.getTime() - user.emailVerifyLastSentAt.getTime();
      if (msSinceLast < RESEND_RATE_LIMIT_MS) {
        // Silently swallow to avoid user enumeration (but still rate-limited server-side).
        return;
      }
    }

    const token = generateToken();
    const tokenHash = hashToken(token);
    const tokenExpiry = new Date(now.getTime() + EMAIL_VERIFY_TOKEN_TTL_MS);

    await this.prisma.$transaction([
      // Update User with new token hash and timestamp.
      this.prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerifyTokenHash: tokenHash,
          emailVerifyTokenExpiresAt: tokenExpiry,
          emailVerifyLastSentAt: now,
        },
      }),
      // Invalidate existing OtpCode rows for this purpose.
      this.prisma.otpCode.updateMany({
        where: { userId: user.id, purpose: 'EMAIL_VERIFY', consumedAt: null },
        data: { consumedAt: now },
      }),
      // Create new OtpCode for the new token.
      this.prisma.otpCode.create({
        data: {
          userId: user.id,
          purpose: 'EMAIL_VERIFY',
          kind: 'TOKEN',
          codeHash: tokenHash,
          expiresAt: tokenExpiry,
        },
      }),
    ]);

    await this.mail.sendVerificationEmail(user.email, token);
    await this.audit.log({
      actorUserId: user.id,
      action: 'auth.verification_resent',
      entityType: 'User',
      entityId: user.id,
      ipHash: ipAddress,
    });
  }

  async verifyEmail(token: string): Promise<void> {
    const codeHash = hashToken(token);
    const now = new Date();

    // Task 2.2: check the User.emailVerifyTokenHash field first (new flow).
    const userByHash = await this.prisma.user.findFirst({
      where: { emailVerifyTokenHash: codeHash },
    });

    if (userByHash) {
      if (!userByHash.emailVerifyTokenExpiresAt || userByHash.emailVerifyTokenExpiresAt <= now) {
        throw new BadRequestException({
          code: 'TOKEN_EXPIRED',
          message:
            'Verification token has expired. Request a new one via POST /api/v1/auth/resend-verification.',
        });
      }
      if (userByHash.emailVerifiedAt) {
        throw new BadRequestException({
          code: 'TOKEN_EXPIRED',
          message: 'Email already verified.',
        });
      }

      await this.prisma.user.update({
        where: { id: userByHash.id },
        data: {
          emailVerifiedAt: now,
          status: 'ACTIVE',
          // Clear token fields after use.
          emailVerifyTokenHash: null,
          emailVerifyTokenExpiresAt: null,
        },
      });

      // Also consume any matching OtpCode rows for consistency.
      await this.prisma.otpCode.updateMany({
        where: { userId: userByHash.id, purpose: 'EMAIL_VERIFY', consumedAt: null },
        data: { consumedAt: now },
      });

      await this.audit.log({
        actorUserId: userByHash.id,
        action: 'user.email_verified',
        entityType: 'User',
        entityId: userByHash.id,
      });
      return;
    }

    // Fall back to OtpCode lookup (supports tokens issued before this migration).
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        codeHash,
        purpose: 'EMAIL_VERIFY',
        consumedAt: null,
        expiresAt: { gt: now },
      },
    });

    if (!otp) {
      // Check if an OtpCode exists but is expired/consumed.
      const anyMatch = await this.prisma.otpCode.findFirst({ where: { codeHash } });
      if (anyMatch) {
        throw new BadRequestException({
          code: 'TOKEN_EXPIRED',
          message:
            'Verification token expired or already used. Request a new one via POST /api/v1/auth/resend-verification.',
        });
      }
      throw new UnauthorizedException('Invalid verification token');
    }

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: otp.userId },
        data: {
          emailVerifiedAt: now,
          status: 'ACTIVE',
          emailVerifyTokenHash: null,
          emailVerifyTokenExpiresAt: null,
        },
      }),
    ]);

    await this.audit.log({
      actorUserId: otp.userId,
      action: 'user.email_verified',
      entityType: 'User',
      entityId: otp.userId,
    });
  }

  // --- Login / sessions -------------------------------------------------------

  async login(input: {
    email: string;
    password: string;
    totpCode?: string;
    ipHash?: string;
    userAgent?: string;
  }): Promise<{
    userId: string;
    roles: string[];
    emailVerified: boolean;
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    nextStep?: string;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { roleAssignments: true },
    });

    if (!user) {
      // Constant-time-ish delay to blunt user-enumeration timing attacks.
      await this.hashPassword('dummy_password_to_burn_time');
      throw new UnauthorizedException('Invalid credentials');
    }

    const now = new Date();

    if (user.status === 'SUSPENDED' || user.status === 'DELETED') {
      await this.audit.log({
        actorUserId: user.id,
        action: 'auth.login_rejected_status',
        entityType: 'User',
        entityId: user.id,
        detailJson: JSON.stringify({ status: user.status }),
        ipHash: input.ipHash,
      });
      throw new UnauthorizedException(
        user.status === 'SUSPENDED'
          ? 'Account suspended. Contact support.'
          : 'Account unavailable.',
      );
    }

    if (user.lockedUntil && user.lockedUntil > now) {
      const retryAfterSec = Math.ceil((user.lockedUntil.getTime() - now.getTime()) / 1000);
      throw new HttpException(
        {
          message: 'Too many failed login attempts. Try again later.',
          retryAfter: retryAfterSec,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const passwordValid = await this.verifyPassword(user.passwordHash, input.password);
    if (!passwordValid) {
      const failedLogins = user.failedLogins + 1;
      const shouldLock = failedLogins >= FAILED_LOGIN_LOCK_THRESHOLD;
      await this.prisma.user.update({
        where: { id: user.id },
        data: {
          failedLogins,
          lockedUntil: shouldLock ? new Date(now.getTime() + LOCK_WINDOW_MS) : null,
        },
      });
      if (shouldLock) {
        await this.mail.sendAccountLockAlertEmail(user.email);
        // Task 14.4 — SECURITY_EVENT via NotificationService
        await this.notifications.dispatch({
          userId: user.id,
          event: 'SECURITY_EVENT',
          subject: 'Your KejaLens account has been temporarily locked',
          body: 'Your account has been locked after multiple failed login attempts. If this was not you, contact support.',
          data: { action: 'account_locked' },
        });
      }
      await this.audit.log({
        actorUserId: user.id,
        action: 'auth.login_failed',
        entityType: 'User',
        entityId: user.id,
        ipHash: input.ipHash,
        detailJson: JSON.stringify({ failedLogins, locked: shouldLock }),
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null },
    });

    const roles = [user.role, ...user.roleAssignments.map((r) => r.role)];
    const preferences = readPreferences(user.preferencesJson);
    const mfaEnforced = preferences.mfaEnforced === true;

    // TOTP challenge for users with MFA enrolled (or admin-enforced).
    if (user.totpSecretEncrypted) {
      if (!input.totpCode) {
        return {
          userId: user.id,
          roles,
          emailVerified: !!user.emailVerifiedAt,
          accessToken: '',
          refreshToken: '',
          sessionId: '',
          nextStep: 'TOTP_REQUIRED',
        };
      }
      const secret = this.decryptTotp(user.totpSecretEncrypted);
      if (!authenticator.verify({ token: input.totpCode, secret })) {
        throw new UnauthorizedException('Invalid TOTP code');
      }
    } else if (mfaEnforced) {
      // Admin-enforced MFA: no session until the user enrols a TOTP factor.
      return {
        userId: user.id,
        roles,
        emailVerified: !!user.emailVerifiedAt,
        accessToken: '',
        refreshToken: '',
        sessionId: '',
        nextStep: 'MFA_ENROLL_REQUIRED',
      };
    }

    await this.detectSuspiciousLogin(user.id, user.email, input.ipHash, input.userAgent);

    const issued = await this.issueSession({
      userId: user.id,
      roles,
      ipHash: input.ipHash,
      userAgent: input.userAgent,
      now,
    });

    await this.audit.log({
      actorUserId: user.id,
      actorRole: user.role,
      action: 'auth.login',
      entityType: 'User',
      entityId: user.id,
      ipHash: input.ipHash,
      detailJson: JSON.stringify({ sessionId: issued.sessionId }),
    });

    return {
      userId: user.id,
      roles,
      emailVerified: !!user.emailVerifiedAt,
      accessToken: issued.accessToken,
      refreshToken: issued.refreshToken,
      sessionId: issued.sessionId,
    };
  }

  /**
   * Conservative suspicious-login heuristic: alert only when the account has
   * recent active sessions AND the current device fingerprint (hashed
   * user-agent) or source IP hash has never been seen for this account in the
   * lookback window. False positives are traded for coverage deliberately.
   */
  private async detectSuspiciousLogin(
    userId: string,
    email: string,
    ipHash: string | undefined,
    userAgent: string | undefined,
  ): Promise<void> {
    const lookbackStart = new Date(Date.now() - SUSPICIOUS_SESSION_LOOKBACK_MS);
    const priorSessions = await this.prisma.session.findMany({
      where: { userId, createdAt: { gte: lookbackStart } },
      select: { ipHash: true, userAgentTrunc: true },
    });
    if (priorSessions.length === 0) {
      return;
    }
    const deviceFingerprint = hashToken(`${userId}:${userAgent ?? ''}`);
    const priorFingerprints = new Set(
      priorSessions.map((s) => hashToken(`${userId}:${s.userAgentTrunc ?? ''}`)),
    );
    const knownDevice = priorFingerprints.has(deviceFingerprint);
    const knownIp = ipHash ? priorSessions.some((s) => s.ipHash === ipHash) : true;
    const newDevice = !knownDevice;
    const changedIp = knownDevice && !knownIp;

    if (newDevice || changedIp) {
      const detail = newDevice
        ? 'a sign-in from a device we have not seen before'
        : 'a sign-in from a new network/IP for a known device';
      await this.mail.sendSecurityAlertEmail(email, detail);
      await this.audit.log({
        actorUserId: userId,
        action: 'auth.login_suspicious',
        entityType: 'User',
        entityId: userId,
        ipHash,
        detailJson: JSON.stringify({ reason: newDevice ? 'new_device' : 'changed_ip' }),
      });
    }
  }

  private async issueSession(input: {
    userId: string;
    roles: string[];
    ipHash?: string;
    userAgent?: string;
    absoluteExpiresAt?: Date;
    now: Date;
  }): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const env = getEnv();
    const refreshToken = generateToken();
    const session = await this.prisma.session.create({
      data: {
        userId: input.userId,
        tokenHash: hashToken(refreshToken),
        // Divergence note: the schema column is named `refreshToken` but its
        // declared type is a non-null unique string, so plaintext was never a
        // viable option. It stores sha256(currentAccessTokenJWT) and binds the
        // issued access token to the session row for instant revocation on
        // refresh/logout. The refresh token itself lives only hashed, in
        // tokenHash.
        refreshToken: 'pending-access-token',
        createdAt: input.now,
        lastSeenAt: input.now,
        expiresAt: this.refreshExpiry(input.now),
        absoluteExpiresAt: input.absoluteExpiresAt ?? this.absoluteExpiry(input.now),
        ipHash: input.ipHash,
        userAgentTrunc: input.userAgent?.slice(0, 128),
        deviceInfo: input.userAgent?.slice(0, 128),
        ipAddress: null,
      },
      select: { id: true },
    });
    const accessToken = signAccessToken(
      { sub: input.userId, sid: session.id, roles: input.roles },
      env.SESSION_SECRET,
      this.accessTokenTtlSeconds(),
    );
    await this.prisma.session.update({
      where: { id: session.id },
      data: { refreshToken: hashToken(accessToken) },
    });
    return { accessToken, refreshToken, sessionId: session.id };
  }

  async refresh(input: {
    refreshToken: string;
    ipHash?: string;
    userAgent?: string;
  }): Promise<{ accessToken: string; refreshToken: string; sessionId: string }> {
    const tokenHash = hashToken(input.refreshToken);
    const now = new Date();
    const session = await this.prisma.session.findFirst({
      where: { tokenHash, revokedAt: null, absoluteExpiresAt: { gt: now } },
    });
    if (!session) {
      throw new UnauthorizedException('Refresh token invalid or expired');
    }

    const env = getEnv();
    const newRefreshToken = generateToken();
    const accessToken = signAccessToken(
      { sub: session.userId, sid: session.id, roles: [] },
      env.SESSION_SECRET,
      this.accessTokenTtlSeconds(),
    );
    await this.prisma.session.update({
      where: { id: session.id },
      data: {
        tokenHash: hashToken(newRefreshToken),
        refreshToken: hashToken(accessToken),
        rotatedAt: now,
        lastSeenAt: now,
        expiresAt: this.refreshExpiry(now),
        ...(input.ipHash ? { ipHash: input.ipHash } : {}),
        ...(input.userAgent ? { userAgentTrunc: input.userAgent.slice(0, 128) } : {}),
      },
    });
    await this.audit.log({
      actorUserId: session.userId,
      action: 'auth.refresh',
      entityType: 'Session',
      entityId: session.id,
      ipHash: input.ipHash,
    });
    return { accessToken, refreshToken: newRefreshToken, sessionId: session.id };
  }

  async logout(input: {
    refreshToken?: string;
    accessToken?: string;
    userId?: string;
  }): Promise<void> {
    const now = new Date();
    if (input.refreshToken) {
      await this.prisma.session.updateMany({
        where: { tokenHash: hashToken(input.refreshToken), revokedAt: null },
        data: { revokedAt: now },
      });
    }
    if (input.accessToken) {
      await this.prisma.session.updateMany({
        where: { refreshToken: hashToken(input.accessToken), revokedAt: null },
        data: { revokedAt: now },
      });
    }
    if (input.userId) {
      await this.audit.log({
        actorUserId: input.userId,
        action: 'auth.logout',
        entityType: 'Session',
        entityId: 'current',
      });
    }
  }

  async listSessions(userId: string) {
    const sessions = await this.prisma.session.findMany({
      where: { userId, revokedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userAgentTrunc: true,
        deviceInfo: true,
        ipHash: true,
        createdAt: true,
        lastSeenAt: true,
        rotatedAt: true,
        expiresAt: true,
        absoluteExpiresAt: true,
      },
    });
    return sessions.map((s) => ({
      id: s.id,
      device: s.deviceInfo ?? s.userAgentTrunc ?? 'Unknown device',
      ipHint: s.ipHash ? s.ipHash.slice(0, 8) : null,
      createdAt: s.createdAt,
      lastSeenAt: s.lastSeenAt,
      rotatedAt: s.rotatedAt,
      expiresAt: s.expiresAt,
      absoluteExpiresAt: s.absoluteExpiresAt,
    }));
  }

  async revokeSession(userId: string, sessionId: string): Promise<boolean> {
    const result = await this.prisma.session.updateMany({
      where: { id: sessionId, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (result.count > 0) {
      await this.audit.log({
        actorUserId: userId,
        action: 'auth.session_revoked',
        entityType: 'Session',
        entityId: sessionId,
      });
    }
    return result.count > 0;
  }

  // --- Password reset ---------------------------------------------------------

  async forgotPassword(email: string): Promise<{ devResetToken?: string }> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Enumeration-safe: always return the same success shape.
    if (!user || user.status === 'DELETED') {
      return {};
    }

    const token = generateToken();
    await this.prisma.$transaction([
      this.prisma.otpCode.updateMany({
        where: { userId: user.id, purpose: 'PASSWORD_RESET', consumedAt: null },
        data: { consumedAt: new Date() },
      }),
      this.prisma.otpCode.create({
        data: {
          userId: user.id,
          purpose: 'PASSWORD_RESET',
          kind: 'TOKEN',
          codeHash: hashToken(token),
          expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
        },
      }),
    ]);
    await this.mail.sendPasswordResetEmail(user.email, token);
    await this.audit.log({
      actorUserId: user.id,
      action: 'auth.password_reset_requested',
      entityType: 'User',
      entityId: user.id,
    });

    const result: { devResetToken?: string } = {};
    if (getEnv().NODE_ENV !== 'production') {
      result.devResetToken = token;
    }
    return result;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHashValue = hashToken(token);
    const now = new Date();

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        codeHash: tokenHashValue,
        purpose: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { gt: now },
      },
    });
    if (!otp) {
      throw new UnauthorizedException('Invalid or expired reset token');
    }

    const passwordHash = await this.hashPassword(newPassword);

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: otp.userId },
        data: { passwordHash, failedLogins: 0, lockedUntil: null },
      }),
      this.prisma.session.updateMany({
        where: { userId: otp.userId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.otpCode.updateMany({
        where: { userId: otp.userId, consumedAt: null },
        data: { consumedAt: now },
      }),
    ]);
    await this.audit.log({
      actorUserId: otp.userId,
      action: 'auth.password_reset_completed',
      entityType: 'User',
      entityId: otp.userId,
    });
    // Task 14.4 — PASSWORD_CHANGE via NotificationService
    await this.notifications.dispatch({
      userId: otp.userId,
      event: 'PASSWORD_CHANGE',
      subject: 'Your KejaLens password has been changed',
      body: 'Your password was successfully reset. If you did not make this change, contact support immediately.',
      data: { action: 'password_reset' },
    });
  }

  // --- OTP (numeric) ----------------------------------------------------------

  async requestOtp(userId: string, purpose: string): Promise<{ devCode?: string }> {
    const code = generateNumericCode();
    await this.prisma.otpCode.create({
      data: {
        userId,
        purpose: purpose as never,
        kind: 'NUMERIC',
        codeHash: hashToken(code),
        expiresAt: new Date(Date.now() + OTP_NUMERIC_TTL_MS),
      },
    });
    const result: { devCode?: string } = {};
    if (getEnv().NODE_ENV !== 'production') {
      result.devCode = code;
    }
    return result;
  }

  async verifyOtp(userId: string, code: string, purpose: string): Promise<void> {
    const codeHash = hashToken(code);
    const now = new Date();

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        userId,
        codeHash,
        purpose: purpose as never,
        consumedAt: null,
        expiresAt: { gt: now },
      },
    });
    if (!otp) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    await this.prisma.otpCode.update({
      where: { id: otp.id },
      data: { consumedAt: now },
    });

    if (purpose === 'PHONE_VERIFY') {
      await this.prisma.user.update({
        where: { id: userId },
        data: { phoneVerifiedAt: now },
      });
    }
  }

  // --- TOTP MFA ---------------------------------------------------------------

  async enrollMfa(userId: string): Promise<{ secret: string; otpauthUrl: string }> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = authenticator.generateSecret(32);
    const otpauthUrl = authenticator.keyuri(user.email, 'KejaLens', secret);
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecretEncrypted: this.encryptTotp(secret), mfaEnabled: false },
    });
    await this.audit.log({
      actorUserId: userId,
      action: 'auth.mfa_enrol_started',
      entityType: 'User',
      entityId: userId,
    });
    return { secret, otpauthUrl };
  }

  async verifyMfa(userId: string, totpCode: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpSecretEncrypted) {
      throw new UnauthorizedException('MFA not enrolled');
    }
    const secret = this.decryptTotp(user.totpSecretEncrypted);
    if (!authenticator.verify({ token: totpCode, secret })) {
      throw new UnauthorizedException('Invalid TOTP code');
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { mfaEnabled: true },
    });
    await this.audit.log({
      actorUserId: userId,
      action: 'auth.mfa_enabled',
      entityType: 'User',
      entityId: userId,
    });
  }

  /** Admin enforcement: the user must enrol TOTP before their next sign-in completes. */
  async enforceMfaForUser(adminId: string, userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    const preferences = readPreferences(user.preferencesJson);
    await this.prisma.user.update({
      where: { id: userId },
      data: { preferencesJson: JSON.stringify({ ...preferences, mfaEnforced: true }) },
    });
    await this.mail.sendMfaEnforcedEmail(user.email);
    await this.audit.log({
      actorUserId: adminId,
      actorRole: 'ADMIN',
      action: 'auth.mfa_enforced',
      entityType: 'User',
      entityId: userId,
    });
  }

  async acceptEmployeeInvite(token: string, password: string): Promise<{ userId: string }> {
    const { createHash } = await import('crypto');
    const { hash: argon2HashFn } = await import('@node-rs/argon2');

    const codeHash = createHash('sha256').update(token).digest('hex');
    const otp = await this.prisma.otpCode.findFirst({
      where: {
        codeHash,
        purpose: 'EMPLOYEE_INVITE',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });

    if (!otp) {
      throw new UnauthorizedException('Invalid or expired invitation token');
    }

    const passwordHash = await argon2HashFn(password, ARGON2_OPTIONS);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: otp.userId },
        data: {
          passwordHash,
          status: 'ACTIVE',
          emailVerifiedAt: new Date(),
        },
      }),
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: new Date() },
      }),
    ]);

    await this.audit.log({
      actorUserId: otp.userId,
      action: 'employee.invite_accepted',
      entityType: 'User',
      entityId: otp.userId,
    });

    return { userId: otp.userId };
  }
}
