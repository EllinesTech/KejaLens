import { z } from 'zod';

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
  /**
   * Streaming scan byte cap for listing media objects. Objects larger than
   * this are never sent to ClamAV; their ListingImage row is flagged
   * SKIPPED_TOO_LARGE (excluded from CLEAN-gated reads and from the retry
   * sweep) so oversized media stays unserved until resolved by an operator.
   */
  CLAMAV_MAX_SCAN_BYTES: z.coerce.number().int().positive().default(100 * 1024 * 1024),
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
  /** Paystack — primary provider; leave empty until merchant-account credentials exist. */
  PAYSTACK_SECRET_KEY: z.string().default(''),
  PAYSTACK_PUBLIC_KEY: z.string().default(''),
  PAYSTACK_BASE_URL: z.string().default('https://api.paystack.co'),
  PAYSTACK_WEBHOOK_SECRET: z.string().default(''),
  PAYSTACK_LIVE_SECRET_KEY: z.string().default(''),
  /** PayPal — international payments; disabled until credentials exist. */
  PAYPAL_CLIENT_ID: z.string().default(''),
  PAYPAL_CLIENT_SECRET: z.string().default(''),
  PAYPAL_MODE: z.string().default('sandbox'),
  PAYPAL_BASE_URL: z.string().default('https://api-m.sandbox.paypal.com'),
  PAYPAL_WEBHOOK_ID: z.string().default(''),
  /** Default primary payment provider (Paystack-first decision). */
  PAYMENTS_DEFAULT_PRIMARY: z.string().default('PAYSTACK'),
  /** API base URL — used for payment callback URLs. Leave empty in dev (callbacks use ngrok etc). */
  API_BASE_URL: z.string().default(''),
  /** WhatsApp Business API credentials — leave empty to use stub mode. */
  WHATSAPP_TOKEN: z.string().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(''),
  WHATSAPP_VERIFY_TOKEN: z.string().default(''),
  /** OpenAI API key for Ellinea AI — leave empty to use unavailable mode. */
  OPENAI_API_KEY: z.string().default(''),
  /**
   * Comma-separated list of trusted proxy IPs/CIDRs passed to Fastify's
   * trustProxy option. Leave empty (default) to trust no proxy: req.ip will
   * be the raw socket address, so X-Forwarded-For cannot spoof rate-limit
   * buckets. For Cloudflare-proxied deployments, set to Cloudflare's
   * published IP ranges.
   */
  TRUSTED_PROXIES: z.string().default(''),
  /** Google Drive backup service account key — full JSON blob. Leave empty in dev (backup jobs fail gracefully). */
  GOOGLE_SERVICE_ACCOUNT_KEY: z.string().default(''),
  /** AES-256 key for encrypting DB dumps and private docs — 64-char hex. Leave empty in dev. */
  BACKUP_ENCRYPTION_KEY: z
    .string()
    .length(64)
    .default('0000000000000000000000000000000000000000000000000000000000000000'),
  /** Google Drive folder ID of KejaLens_Backups/ root folder. Leave empty in dev. */
  BACKUP_DRIVE_FOLDER_ID: z.string().default(''),
  /**
   * R2 private bucket name for verification documents (no public access).
   * Must be a separate bucket from the public media bucket.
   * Leave empty in dev; private document upload/retrieval will throw.
   */
  R2_PRIVATE_BUCKET_NAME: z.string().default(''),
  /**
   * TTL in seconds for presigned GET URLs issued for private documents.
   * Hard-capped at 900 s (15 minutes) by PrivateDocsService regardless of this value.
   * Default: 900.
   */
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(900),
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
    _env = result.data;
  }
  return _env;
}

export const env = new Proxy({} as Env, {
  get(_target, prop: string) {
    return getEnv()[prop as keyof Env];
  },
});
