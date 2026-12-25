import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';
import { z } from 'zod';

// ---------------------------------------------------------------------------
// Zod schemas kept for internal service-layer use and legacy controller code
// ---------------------------------------------------------------------------

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

/**
 * Self-service selectable UserRole values. Privileged values (ADMIN,
 * SUPER_ADMIN) are never accepted from request bodies; role claims from
 * clients are not trusted for privilege — only User.role /
 * UserRoleAssignment rows written by admins grant elevated roles.
 */
export const SELECTABLE_USER_ROLES = [
  'SEEKER',
  'OWNER',
  'LANDLORD',
  'AGENT',
  'DEVELOPER',
] as const;

export type SelectableUserRole = (typeof SELECTABLE_USER_ROLES)[number];

/** Roles the caller may NOT select via self-service registration. */
const PRIVILEGED_ROLES = new Set(['ADMIN', 'SUPER_ADMIN']);

const COMMON_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '123456',
  '123456789',
  '1234567890',
  'qwerty',
  'qwerty123',
  'letmein',
  'iloveyou',
  'welcome123',
  'admin123',
  'abcd123456',
  'kenya2024',
  'kejalens123',
]);

export const passwordPolicy = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .refine((p) => /[A-Z]/.test(p), 'Password must contain an uppercase letter')
  .refine((p) => /[a-z]/.test(p), 'Password must contain a lowercase letter')
  .refine((p) => /[0-9]/.test(p), 'Password must contain a digit')
  .refine((p) => /[^A-Za-z0-9]/.test(p), 'Password must contain a special character')
  .refine(
    (p) => !COMMON_PASSWORDS.has(p.toLowerCase()),
    'Password is too common or easily guessed',
  );

export const registerBodySchema = z.object({
  email: z.string().email(),
  password: passwordPolicy,
  fullName: z.string().min(1).max(120),
  phone: z.string().regex(E164_REGEX, 'Phone must be E.164 format').optional(),
  role: z
    .enum(SELECTABLE_USER_ROLES)
    .optional()
    .transform((v) => v ?? 'SEEKER'),
  termsAccepted: z.boolean().refine((v) => v === true, 'Terms must be accepted'),
  privacyAccepted: z.boolean().refine((v) => v === true, 'Privacy policy must be accepted'),
  marketingConsent: z.boolean().optional(),
  aiConsent: z.boolean().optional(),
  // Legacy: requestedRoles kept for backward-compat; role takes precedence
  requestedRoles: z
    .array(z.string())
    .optional()
    .transform((arr) => arr?.filter((r) => !PRIVILEGED_ROLES.has(r))),
});

export const verifyEmailBodySchema = z.object({
  token: z.string().min(1),
});

export const resendVerificationBodySchema = z.object({
  email: z.string().email(),
});

export const loginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export const forgotPasswordBodySchema = z.object({
  email: z.string().email(),
});

export const resetPasswordBodySchema = z.object({
  token: z.string().min(1),
  newPassword: passwordPolicy,
});

export const otpRequestBodySchema = z.object({
  purpose: z.enum(['EMAIL_VERIFY', 'PHONE_VERIFY', 'PASSWORD_RESET', 'MFA_ENROLL']),
});

export const otpVerifyBodySchema = z.object({
  code: z.string().min(1),
  purpose: z.enum(['EMAIL_VERIFY', 'PHONE_VERIFY', 'PASSWORD_RESET', 'MFA_ENROLL']),
});

export const mfaVerifyBodySchema = z.object({
  totpCode: z.string().min(1),
});

// ---------------------------------------------------------------------------
// Password strength validator (class-validator custom decorator)
// ---------------------------------------------------------------------------

function PasswordStrong(options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'passwordStrong',
      target: (object as { constructor: Function }).constructor,
      propertyName,
      options: {
        message:
          'Password must be ≥10 chars with at least one uppercase, one lowercase, one digit, and one special character',
        ...options,
      },
      validator: {
        validate(value: unknown, _args: ValidationArguments) {
          if (typeof value !== 'string') return false;
          if (value.length < 10) return false;
          if (!/[A-Z]/.test(value)) return false;
          if (!/[a-z]/.test(value)) return false;
          if (!/[0-9]/.test(value)) return false;
          if (!/[^A-Za-z0-9]/.test(value)) return false;
          if (COMMON_PASSWORDS.has(value.toLowerCase())) return false;
          return true;
        },
      },
    });
  };
}

// ---------------------------------------------------------------------------
// class-validator DTOs (used by NestJS global ValidationPipe)
// ---------------------------------------------------------------------------

/** Roles the user may select at registration. */
export enum SelectableRole {
  SEEKER = 'SEEKER',
  OWNER = 'OWNER',
  LANDLORD = 'LANDLORD',
  AGENT = 'AGENT',
  DEVELOPER = 'DEVELOPER',
}

/**
 * Task 2.1 — POST /api/v1/auth/register
 *
 * Validates: Requirements 8.1, 8.2, 8.5, 8.6
 */
export class RegisterDto {
  @IsEmail({}, { message: 'email must be a valid email address' })
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  @PasswordStrong()
  @IsString()
  password!: string;

  @IsEnum(SelectableRole, {
    message: `role must be one of: ${Object.values(SelectableRole).join(', ')}`,
  })
  @IsOptional()
  role?: SelectableRole;

  @IsString()
  @IsOptional()
  @Matches(/^\+[1-9]\d{7,14}$/, { message: 'phone must be in E.164 format' })
  phone?: string;

  @IsBoolean({ message: 'termsAccepted must be a boolean true' })
  termsAccepted!: boolean;

  @IsBoolean({ message: 'privacyAccepted must be a boolean true' })
  privacyAccepted!: boolean;

  @IsBoolean()
  @IsOptional()
  marketingConsent?: boolean;

  @IsBoolean()
  @IsOptional()
  aiConsent?: boolean;
}

/**
 * Task 2.2 — POST /api/v1/auth/verify-email
 */
export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty()
  token!: string;
}

/**
 * Task 2.2 — POST /api/v1/auth/resend-verification
 */
export class ResendVerificationDto {
  @IsEmail({}, { message: 'email must be a valid email address' })
  email!: string;
}
