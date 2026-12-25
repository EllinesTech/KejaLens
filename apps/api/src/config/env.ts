import { z } from 'zod';

/** All-zero 256-bit key used as the development placeholder. Must never be used in production. */
const DEV_ZERO_KEY = '0'.repeat(64);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url('DATABASE_URL must be a valid URL'),
  MEILISEARCH_HOST: z.string().url('MEILISEARCH_HOST must be a valid URL'),
  MEILISEARCH_MASTER_KEY: z.string().min(1, 'MEILISEARCH_MASTER_KEY is required'),
  WEB_ORIGIN: z.string().optional(),
  SESSION_SECRET: z.string().min(32).default('dev_session_secret_32_chars_minimum_xyz'),
  DOCUMENT_ENCRYPTION_KEY: z
    .string()
    .length(64)
    .default('0000000000000000000000000000000000000000000000000000000000000000'),
  CLAMAV_HOST: z.string().default('localhost'),
  /** Secret key for the admin reindex endpoint (API key auth fallback). */
  ADMIN_REINDEX_SECRET: z.string().min(16).default('dev_reindex_secret_32_chars_xyz_1234'),
  /** Access-token TTL in minutes; refresh-token idle TTL in days; absolute session cap in days. */
  ACCESS_TOKEN_TTL_MINUTES: z.coerce.number().int().positive().default(15),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  REFRESH_ABSOLUTE_TTL_DAYS: z.coerce.number().int().positive().default(14),
  /** Resend transactional email API key — leave empty to log-only (dev default). */
  RESEND_API_KEY: z.string().default(''),
  /** Africa's Talking SMS credentials — leave empty to log-only. */
  AT_API_KEY: z.string().default(''),
  AT_USERNAME: z.string().default(''),
  AT_SENDER_ID: z.string().default(''),
  /** VAPID keys for web-push — leave empty to disable push (dev default). */
  VAPID_PUBLIC_KEY: z.string().default(''),
  VAPID_PRIVATE_KEY: z.string().default(''),
  VAPID_SUBJECT: z.string().default('mailto:support@kejalens.co.ke'),
  /** M-Pesa / Daraja — leave empty to disable STK Push (dev default). */
  MPESA_CONSUMER_KEY: z.string().default(''),
  MPESA_CONSUMER_SECRET: z.string().default(''),
  MPESA_SHORTCODE: z.string().default(''),
  MPESA_PASSKEY: z.string().default(''),
  MPESA_CALLBACK_URL: z.string().default(''),
  /** Stripe — leave empty to disable Stripe checkout (dev default). */
  STRIPE_SECRET_KEY: z.string().default(''),
  STRIPE_WEBHOOK_SECRET: z.string().default(''),
  /** API base URL — used for payment callback URLs. Leave empty in dev (callbacks use ngrok etc). */
  API_BASE_URL: z.string().default(''),
});

export type Env = z.infer<typeof envSchema>;

let _env: Env;

export function getEnv(): Env {
  if (!_env) {
    const result = envSchema.safeParse(process.env);
    if (!result.success) {
      const issues = result.error.issues
        .map((i) => `  ${i.path.join('.')}: ${i.message}`)
        .join('\n');
      throw new Error(`Environment validation failed:\n${issues}`);
    }
    const data = result.data;

    // Reject the all-zero development key in production. Logging the key value
    // is intentionally avoided — only the fact that it is invalid is recorded.
    if (data.NODE_ENV === 'production' && data.DOCUMENT_ENCRYPTION_KEY === DEV_ZERO_KEY) {
      throw new Error(
        'DOCUMENT_ENCRYPTION_KEY must not be the all-zero development placeholder in production. ' +
          'Set a 64-hex-character (256-bit) random key.',
      );
    }

    _env = data;
  }
  return _env;
}

export const env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return getEnv()[prop as keyof Env];
  },
});
