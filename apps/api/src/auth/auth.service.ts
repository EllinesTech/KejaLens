import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, createCipheriv, createDecipheriv } from 'crypto';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';
import { PrismaService } from '../database/prisma.service';
import { getEnv } from '../config/env';

const ARGON2_OPTIONS = {
  memoryCost: 65536, // 64 MiB
  timeCost: 3,
  parallelism: 1,
};

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async hashPassword(password: string): Promise<string> {
    return argon2Hash(password, ARGON2_OPTIONS);
  }

  async verifyPassword(hash: string, password: string): Promise<boolean> {
    return argon2Verify(hash, password);
  }

  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  generateToken(): string {
    return randomBytes(32).toString('hex');
  }

  generateNumericCode(): string {
    const num = Math.floor(100000 + Math.random() * 900000);
    return num.toString();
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

  async register(input: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    requestedRoles?: string[];
  }): Promise<{ enumSafe: true; devVerificationToken?: string }> {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      return { enumSafe: true };
    }

    const passwordHash = await this.hashPassword(input.password);
    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: input.fullName,
        phone: input.phone,
        status: 'PENDING',
      },
    });

    const rolesToAssign = ['HUNTER', ...(input.requestedRoles ?? [])];
    const uniqueRoles = [...new Set(rolesToAssign)];

    await this.prisma.userRole.createMany({
      data: uniqueRoles.map((role) => ({ userId: user.id, role: role as never })),
      skipDuplicates: true,
    });

    const verificationToken = this.generateToken();
    const tokenHash = this.hashToken(verificationToken);
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose: 'EMAIL_VERIFY',
        kind: 'TOKEN',
        codeHash: tokenHash,
        expiresAt,
      },
    });

    const result: { enumSafe: true; devVerificationToken?: string } = { enumSafe: true };
    if (getEnv().NODE_ENV !== 'production') {
      result.devVerificationToken = verificationToken;
    }
    return result;
  }

  async verifyEmail(token: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const now = new Date();

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        codeHash: tokenHash,
        purpose: 'EMAIL_VERIFY',
        consumedAt: null,
        expiresAt: { gt: now },
      },
    });

    if (!otp) {
      throw new UnauthorizedException('Invalid or expired verification token');
    }

    await this.prisma.$transaction([
      this.prisma.otpCode.update({
        where: { id: otp.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: otp.userId },
        data: { emailVerifiedAt: now, status: 'ACTIVE' },
      }),
    ]);
  }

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
    sessionToken: string;
    nextStep?: string;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { roles: true },
    });

    if (!user) {
      // Constant-time-ish delay to prevent timing attacks
      await this.hashPassword('dummy_password_to_burn_time');
      throw new UnauthorizedException('Invalid credentials');
    }

    const now = new Date();

    if (user.lockedUntil && user.lockedUntil > now) {
      throw new UnauthorizedException('Account temporarily locked');
    }

    const passwordValid = await this.verifyPassword(user.passwordHash, input.password);
    if (!passwordValid) {
      const failedLogins = user.failedLogins + 1;
      const lockedUntil = failedLogins >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null;
      await this.prisma.user.update({
        where: { id: user.id },
        data: { failedLogins, lockedUntil },
      });
      throw new UnauthorizedException('Invalid credentials');
    }

    // Reset failed logins on successful password
    await this.prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: 0, lockedUntil: null },
    });

    // TOTP check for users with MFA enrolled
    if (user.totpSecretEncrypted) {
      if (!input.totpCode) {
        return {
          userId: user.id,
          roles: user.roles.map((r) => r.role),
          emailVerified: !!user.emailVerifiedAt,
          sessionToken: '',
          nextStep: 'TOTP_REQUIRED',
        };
      }
      const secret = this.decryptTotp(user.totpSecretEncrypted);
      const totpValid = authenticator.verify({ token: input.totpCode, secret });
      if (!totpValid) {
        throw new UnauthorizedException('Invalid TOTP code');
      }
    }

    const rawToken = this.generateToken();
    const tokenHash = this.hashToken(rawToken);
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const absoluteExpiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
        createdAt: now,
        lastSeenAt: now,
        expiresAt,
        absoluteExpiresAt,
        ipHash: input.ipHash,
        userAgentTrunc: input.userAgent?.slice(0, 128),
      },
    });

    return {
      userId: user.id,
      roles: user.roles.map((r) => r.role),
      emailVerified: !!user.emailVerifiedAt,
      sessionToken: rawToken,
    };
  }

  async logout(sessionToken: string): Promise<void> {
    const tokenHash = this.hashToken(sessionToken);
    await this.prisma.session.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(email: string): Promise<{ devResetToken?: string }> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Enumeration-safe: always return success shape
    if (!user) {
      return {};
    }

    const token = this.generateToken();
    const tokenHash = this.hashToken(token);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        userId: user.id,
        purpose: 'PASSWORD_RESET',
        kind: 'TOKEN',
        codeHash: tokenHash,
        expiresAt,
      },
    });

    const result: { devResetToken?: string } = {};
    if (getEnv().NODE_ENV !== 'production') {
      result.devResetToken = token;
    }
    return result;
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = this.hashToken(token);
    const now = new Date();

    const otp = await this.prisma.otpCode.findFirst({
      where: {
        codeHash: tokenHash,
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
        data: { passwordHash },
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
  }

  async requestOtp(userId: string, purpose: string): Promise<{ devCode?: string }> {
    const code = this.generateNumericCode();
    const codeHash = this.hashToken(code);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        userId,
        purpose: purpose as never,
        kind: 'NUMERIC',
        codeHash,
        expiresAt,
      },
    });

    const result: { devCode?: string } = {};
    if (getEnv().NODE_ENV !== 'production') {
      result.devCode = code;
    }
    return result;
  }

  async verifyOtp(userId: string, code: string, purpose: string): Promise<void> {
    const codeHash = this.hashToken(code);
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

  async enrollMfa(userId: string): Promise<{ secret: string; qrCodeUrl: string }> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const secret = authenticator.generateSecret();
    const qrCodeUrl = authenticator.keyuri(user.email, 'KejaLens', secret);
    const encryptedSecret = this.encryptTotp(secret);

    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecretEncrypted: encryptedSecret },
    });

    return { secret, qrCodeUrl };
  }

  async verifyMfa(userId: string, totpCode: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    if (!user.totpSecretEncrypted) {
      throw new UnauthorizedException('MFA not enrolled');
    }
    const secret = this.decryptTotp(user.totpSecretEncrypted);
    const valid = authenticator.verify({ token: totpCode, secret });
    if (!valid) {
      throw new UnauthorizedException('Invalid TOTP code');
    }
  }
}
