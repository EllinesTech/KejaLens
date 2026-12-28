/**
 * Resolves the Fastify `trustProxy` value from the TRUSTED_PROXIES environment
 * variable.
 *
 * - Empty / unset → `false`: the adapter trusts no proxy. `req.ip` is the
 *   raw socket address, so a spoofed `X-Forwarded-For` header cannot mint
 *   fresh rate-limit buckets.
 * - Comma-separated list of IPs or CIDRs → array of trimmed entries passed
 *   to `FastifyAdapter({ trustProxy: <array> })`.
 *
 * For Cloudflare-proxied deployments set TRUSTED_PROXIES to Cloudflare's
 * published IP ranges (https://www.cloudflare.com/ips/). The exact production
 * set depends on the origin's network topology and must be configured at
 * deployment time.
 */
export function resolveTrustProxy(raw: string): false | string[] {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  return trimmed
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}
