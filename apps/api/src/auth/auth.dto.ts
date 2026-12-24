import { z } from 'zod';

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
  requestedRoles: z.array(z.enum(['TENANT', 'BUYER', 'OWNER', 'AGENT', 'AGENCY'])).optional(),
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
