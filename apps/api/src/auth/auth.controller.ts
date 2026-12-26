import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { createHash } from 'crypto';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { SessionGuard, REFRESH_COOKIE, LEGACY_SESSION_COOKIE, cookieOptions, RequestUser } from '../common/session.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import { RateLimitGuard } from '../common/rate-limit.guard';
import {
  registerBodySchema,
  verifyEmailBodySchema,
  resendVerificationBodySchema,
  loginBodySchema,
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  otpRequestBodySchema,
  otpVerifyBodySchema,
  mfaVerifyBodySchema,
} from './auth.dto';
import {
  AUTH_THROTTLER_LIMIT,
  AUTH_THROTTLER_NAME,
  AUTH_THROTTLER_TTL_MS,
} from '../common/throttler-exception.filter';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

function ipHashOf(req: FastifyRequest): string {
  return createHash('sha256').update(req.ip ?? '').digest('hex');
}

function userAgentOf(req: FastifyRequest): string {
  return String(req.headers['user-agent'] ?? '').slice(0, 128);
}

function bearerOf(req: FastifyRequest): string | undefined {
  const header = req.headers['authorization'];
  return typeof header === 'string' && header.startsWith('Bearer ')
    ? header.slice('Bearer '.length)
    : undefined;
}

function refreshCookieOf(req: FastifyRequest): string | undefined {
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  return cookies?.[REFRESH_COOKIE] ?? cookies?.[LEGACY_SESSION_COOKIE];
}

function clearAuthCookies(res: FastifyReply): void {
  res.clearCookie(REFRESH_COOKIE, { path: '/' });
  res.clearCookie(LEGACY_SESSION_COOKIE, { path: '/' });
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ [AUTH_THROTTLER_NAME]: { limit: AUTH_THROTTLER_LIMIT, ttl: AUTH_THROTTLER_TTL_MS } })
  async register(@Body() body: unknown) {
    const input = parseOrThrow(registerBodySchema, body);
    const result = await this.auth.register(input);
    return {
      message: 'If that email is new, check your inbox',
      ...(result.devVerificationToken ? { devVerificationToken: result.devVerificationToken } : {}),
    };
  }

  @Post('verify-email')
  @HttpCode(200)
  async verifyEmail(@Body() body: unknown) {
    const input = parseOrThrow(verifyEmailBodySchema, body);
    await this.auth.verifyEmail(input.token);
    return { message: 'Email verified' };
  }

  @Post('resend-verification')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ window: 10 * 60, max: 3 })
  async resendVerification(@Body() body: unknown) {
    const input = parseOrThrow(resendVerificationBodySchema, body);
    await this.auth.resendVerification(input.email);
    return { message: 'If that email needs verification, a new link has been sent' };
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  @Throttle({ [AUTH_THROTTLER_NAME]: { limit: AUTH_THROTTLER_LIMIT, ttl: AUTH_THROTTLER_TTL_MS } })
  async login(
    @Body() body: unknown,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const input = parseOrThrow(loginBodySchema, body);
    const ipHash = createHash('sha256')
      .update(req.ip ?? '')
      .digest('hex');
    const userAgent = (req.headers['user-agent'] ?? '').slice(0, 128);

    const result = await this.auth.login({
      ...input,
      ipHash: ipHashOf(req),
      userAgent: userAgentOf(req),
    });

    if (result.nextStep) {
      return { nextStep: result.nextStep, userId: result.userId };
    }

    res.setCookie(REFRESH_COOKIE, result.refreshToken, cookieOptions());
    res.clearCookie(LEGACY_SESSION_COOKIE, { path: '/' });

    return {
      userId: result.userId,
      sessionId: result.sessionId,
      roles: result.roles,
      emailVerified: result.emailVerified,
      accessToken: result.accessToken,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const rawToken = refreshCookieOf(req);
    if (!rawToken) {
      throw new BadRequestException('Refresh token missing');
    }
    const result = await this.auth.refresh({
      refreshToken: rawToken,
      ipHash: ipHashOf(req),
      userAgent: userAgentOf(req),
    });
    res.setCookie(REFRESH_COOKIE, result.refreshToken, cookieOptions());
    return {
      accessToken: result.accessToken,
      sessionId: result.sessionId,
      tokenType: 'Bearer',
      expiresIn: 900,
    };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async logout(
    @Req() req: FastifyRequest & { user?: RequestUser },
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    await this.auth.logout({
      refreshToken: refreshCookieOf(req),
      accessToken: bearerOf(req),
      userId: req.user?.userId,
    });
    clearAuthCookies(res);
    return { message: 'Logged out' };
  }

  @Get('sessions')
  @UseGuards(SessionGuard)
  async listSessions(@Req() req: FastifyRequest & { user?: RequestUser }) {
    return { sessions: await this.auth.listSessions(req.user!.userId) };
  }

  @Delete('sessions/:id')
  @UseGuards(SessionGuard)
  async revokeSession(
    @Param('id') id: string,
    @Req() req: FastifyRequest & { user?: RequestUser },
  ) {
    const revoked = await this.auth.revokeSession(req.user!.userId, id);
    if (!revoked) {
      throw new BadRequestException('Session not found');
    }
    return { message: 'Session revoked' };
  }

  @Post('forgot-password')
  @HttpCode(200)
  @UseGuards(RateLimitGuard)
  @RateLimit({ window: 15 * 60, max: 5 })
  async forgotPassword(@Body() body: unknown) {
    const input = parseOrThrow(forgotPasswordBodySchema, body);
    const result = await this.auth.forgotPassword(input.email);
    return {
      message: 'If that email exists, a reset link has been sent',
      ...(result.devResetToken ? { devResetToken: result.devResetToken } : {}),
    };
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() body: unknown) {
    const input = parseOrThrow(resetPasswordBodySchema, body);
    await this.auth.resetPassword(input.token, input.newPassword);
    return { message: 'Password reset successful' };
  }

  @Post('otp/request')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  @RateLimit({ window: 10 * 60, max: 3 })
  async requestOtp(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: RequestUser },
  ) {
    const input = parseOrThrow(otpRequestBodySchema, body);
    const result = await this.auth.requestOtp(req.user!.userId, input.purpose);
    return {
      message: 'OTP sent',
      ...(result.devCode ? { devCode: result.devCode } : {}),
    };
  }

  @Post('otp/verify')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async verifyOtp(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: RequestUser },
  ) {
    const input = parseOrThrow(otpVerifyBodySchema, body);
    await this.auth.verifyOtp(req.user!.userId, input.code, input.purpose);
    return { message: 'OTP verified' };
  }

  @Post('mfa/enroll')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async enrollMfa(@Req() req: FastifyRequest & { user?: RequestUser }) {
    return this.auth.enrollMfa(req.user!.userId);
  }

  @Post('mfa/verify')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async verifyMfa(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: RequestUser },
  ) {
    const input = parseOrThrow(mfaVerifyBodySchema, body);
    await this.auth.verifyMfa(req.user!.userId, input.totpCode);
    return { message: 'MFA verified' };
  }

  @Post('employee/accept-invite')
  @HttpCode(200)
  async acceptEmployeeInvite(@Body() body: unknown) {
    const input = parseOrThrow(
      z.object({
        token: z.string().min(1, 'Token is required'),
        password: z.string().min(8, 'Password must be at least 8 characters'),
      }),
      body,
    );
    return this.auth.acceptEmployeeInvite(input.token, input.password);
  }
}
