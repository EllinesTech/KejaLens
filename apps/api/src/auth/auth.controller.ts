import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';
import { createHash } from 'crypto';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { SessionGuard } from '../common/session.guard';
import { RateLimit } from '../common/rate-limit.decorator';
import {
  registerBodySchema,
  verifyEmailBodySchema,
  loginBodySchema,
  forgotPasswordBodySchema,
  resetPasswordBodySchema,
  otpRequestBodySchema,
  otpVerifyBodySchema,
  mfaVerifyBodySchema,
} from './auth.dto';

function parseOrThrow<O, I>(schema: z.ZodType<O, z.ZodTypeDef, I>, input: unknown): O {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new BadRequestException(result.error.issues.map((i) => i.message).join('; '));
  }
  return result.data;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @HttpCode(200)
  async register(@Body() body: unknown) {
    const input = parseOrThrow(registerBodySchema, body);
    const result = await this.auth.register(input);
    return {
      message: 'If that email is new, check your inbox',
      ...(result.devVerificationToken
        ? { devVerificationToken: result.devVerificationToken }
        : {}),
    };
  }

  @Post('verify-email')
  @HttpCode(200)
  async verifyEmail(@Body() body: unknown) {
    const input = parseOrThrow(verifyEmailBodySchema, body);
    await this.auth.verifyEmail(input.token);
    return { message: 'Email verified' };
  }

  @Post('login')
  @HttpCode(200)
  @RateLimit({ window: 15 * 60, max: 5, keyFn: (req) => `${req.ip}:login` })
  async login(
    @Body() body: unknown,
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const input = parseOrThrow(loginBodySchema, body);
    const ipHash = createHash('sha256').update(req.ip ?? '').digest('hex');
    const userAgent = (req.headers['user-agent'] ?? '').slice(0, 128);

    const result = await this.auth.login({
      ...input,
      ipHash,
      userAgent,
    });

    if (result.nextStep === 'TOTP_REQUIRED') {
      return { nextStep: 'TOTP_REQUIRED' };
    }

    res.setCookie('kejalens_session', result.sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
    });

    return {
      userId: result.userId,
      roles: result.roles,
      emailVerified: result.emailVerified,
    };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async logout(
    @Req() req: FastifyRequest,
    @Res({ passthrough: true }) res: FastifyReply,
  ) {
    const rawToken = (req.cookies as Record<string, string | undefined>)?.['kejalens_session'];
    if (rawToken) {
      await this.auth.logout(rawToken);
    }
    res.clearCookie('kejalens_session');
    return { message: 'Logged out' };
  }

  @Post('forgot-password')
  @HttpCode(200)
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
    @Req() req: FastifyRequest & { user?: { userId: string } },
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
    @Req() req: FastifyRequest & { user?: { userId: string } },
  ) {
    const input = parseOrThrow(otpVerifyBodySchema, body);
    await this.auth.verifyOtp(req.user!.userId, input.code, input.purpose);
    return { message: 'OTP verified' };
  }

  @Post('mfa/enroll')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async enrollMfa(@Req() req: FastifyRequest & { user?: { userId: string } }) {
    return this.auth.enrollMfa(req.user!.userId);
  }

  @Post('mfa/verify')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async verifyMfa(
    @Body() body: unknown,
    @Req() req: FastifyRequest & { user?: { userId: string } },
  ) {
    const input = parseOrThrow(mfaVerifyBodySchema, body);
    await this.auth.verifyMfa(req.user!.userId, input.totpCode);
    return { message: 'MFA verified' };
  }
}
