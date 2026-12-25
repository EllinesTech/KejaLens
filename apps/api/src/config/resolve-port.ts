/**
 * Resolves the port the API server should listen on.
 *
 * Priority order:
 *   1. process.env.PORT      — injected by Cloud Run (and similar platforms)
 *   2. process.env.API_PORT  — local-development override
 *   3. 3000                  — hardcoded fallback
 *
 * The function never writes to process.env; it only reads.
 */
export function resolvePort(env: NodeJS.ProcessEnv = process.env): number {
  const raw = (env['PORT'] || undefined) ?? (env['API_PORT'] || undefined);
  if (raw !== undefined && raw !== '') {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return 3000;
}
