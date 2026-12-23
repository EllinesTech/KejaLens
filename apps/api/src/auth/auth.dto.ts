import { z } from 'zod';

const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export const registerBodySchema = z.object({
  email: z.string().email(),
  password: z
    .string()
    .min(10, 'Password must be at least 10 characters')
    .refine((p) => /[A-Z]/.test(p), 'Password must contain an uppercase letter')
    .refine((p) => /[a-z]/.test(p), 'Password must contain a lowercase letter')
    .refine((p) => /[0-9]/.test(p), 'Password must contain a digit'),
  fullName: z.string().min(1).max(120),
  phone: z.string().regex(E164_REGEX, 'Phone must be E.164 format').optional(),
  requestedRoles: z
    .array(z.enum(['TENANT', 'BUYER', 'OWNER', 'AGENT', 'AGENCY']))
    .optional(),
});

export const verifyEmailBodySchema = z.object({
  token: z.string().min(1),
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
  newPassword: z
    .string()
    .min(10)
    .refine((p) => /[A-Z]/.test(p))
    .refine((p) => /[a-z]/.test(p))
    .refine((p) => /[0-9]/.test(p)),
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
