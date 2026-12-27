import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  NEXT_PUBLIC_API_URL: z
    .string()
    .url()
    .default(
      process.env.NODE_ENV === 'production'
        ? 'https://api.kejalens.ellines.co.ke/api/v1'
        : 'http://localhost:4000/api/v1',
    ),
  /**
   * Public base URL for Cloudflare R2 image delivery.
   * Example: https://media.kejalens.co.ke
   * Optional — when absent, image URLs returned by the API are used as-is.
   */
  NEXT_PUBLIC_R2_PUBLIC_URL: z.string().url().optional(),
});

export type WebEnv = z.infer<typeof envSchema>;

let _env: WebEnv;

export function getEnv(): WebEnv {
  if (!_env) {
    const result = envSchema.safeParse({
      NODE_ENV: process.env.NODE_ENV,
      NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
      NEXT_PUBLIC_R2_PUBLIC_URL: process.env.NEXT_PUBLIC_R2_PUBLIC_URL,
    });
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
