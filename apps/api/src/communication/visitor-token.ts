import { createHmac, timingSafeEqual, randomUUID } from 'crypto';
import { getEnv } from '../config/env';

/** Visitor token expiry: 90 days in milliseconds. */
const VISITOR_TOKEN_TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** Cookie name for the server-issued visitor identity. */
export const KL_VISITOR_COOKIE = 'kl_visitor';

function b64urlEncode(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(s: string): Buffer {
  return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}

function computeMac(visitorId: string, issuedAtMs: number, secret: string): string {
  const data = `${visitorId}.${issuedAtMs}`;
  return b64urlEncode(createHmac('sha256', secret).update(data).digest());
}

/** Returns the SESSION_SECRET from the environment (lazy, so test modules can
 *  set process.env.SESSION_SECRET before the first call). */
function getSecret(): string {
  return getEnv().SESSION_SECRET;
}

/**
 * Issues a new visitor token.
 * Returns:
 *   - `visitorId`: the opaque random id to store in the conversation row.
 *   - `cookieValue`: the value to set in the `kl_visitor` cookie, in the form
 *     `<visitorId>.<issuedAtMs>.<mac>`.
 *
 * `issuedAtOverride` is exposed for tests that need to craft a legitimately-signed
 * token with a past timestamp (e.g. to exercise the expiry branch).
 */
export function issueVisitorToken(
  secretOverride?: string,
  issuedAtOverride?: number,
): { visitorId: string; cookieValue: string } {
  const secret = secretOverride ?? getSecret();
  const visitorId = randomUUID();
  const issuedAtMs = issuedAtOverride ?? Date.now();
  const mac = computeMac(visitorId, issuedAtMs, secret);
  const cookieValue = `${visitorId}.${issuedAtMs}.${mac}`;
  return { visitorId, cookieValue };
}

/**
 * Verifies a `kl_visitor` cookie value.
 * Returns the `visitorId` on success, or `null` when the value is malformed,
 * the MAC does not match (timing-safe comparison), or the token has expired.
 */
export function verifyVisitorToken(cookieValue: string, secretOverride?: string): string | null {
  if (!cookieValue) return null;

  const parts = cookieValue.split('.');
  // Format: <visitorId (UUID with 4 dashes = 5 segments)>.<issuedAtMs>.<mac>
  // A UUID has the form xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx (no dots), so
  // splitting on '.' gives exactly 3 parts.
  if (parts.length !== 3) return null;

  const [visitorId, issuedAtStr, mac] = parts;
  if (!visitorId || !issuedAtStr || !mac) return null;

  const issuedAtMs = Number(issuedAtStr);
  if (!Number.isFinite(issuedAtMs) || issuedAtMs <= 0) return null;

  // Timing-safe MAC comparison first: a legitimately-signed token must pass
  // this check before the TTL guard below decides its fate, so expiry is the
  // only remaining reason a well-formed, correctly signed token is rejected.
  const secret = secretOverride ?? getSecret();
  const expected = computeMac(visitorId, issuedAtMs, secret);
  const macBuf = b64urlDecode(mac);
  const expBuf = b64urlDecode(expected);
  if (macBuf.length !== expBuf.length) return null;
  if (!timingSafeEqual(macBuf, expBuf)) return null;

  // Expiry check
  if (Date.now() - issuedAtMs > VISITOR_TOKEN_TTL_MS) return null;
  return visitorId;
}
