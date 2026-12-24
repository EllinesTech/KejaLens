import { createHmac, timingSafeEqual } from 'crypto';

export interface AccessTokenPayload {
  sub: string;
  sid: string;
  roles: string[];
  iat: number;
  exp: number;
}

function b64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlJson(value: unknown): Buffer {
  return Buffer.from(JSON.stringify(value), 'utf8');
}

function hmac(secret: string, data: string): Buffer {
  return createHmac('sha256', secret).update(data).digest();
}

/** Signs a compact HS256 JWT access token. No third-party dependency needed. */
export function signAccessToken(
  payload: Omit<AccessTokenPayload, 'iat' | 'exp'>,
  secret: string,
  ttlSeconds: number,
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' }), 'utf8'));
  const body = b64url(
    b64urlJson({ ...payload, iat: now, exp: now + ttlSeconds }),
  );
  const unsigned = `${header}.${body}`;
  const sig = b64url(hmac(secret, unsigned));
  return `${unsigned}.${sig}`;
}

/** Verifies signature and expiry; returns null for any malformed/expired token. */
export function verifyAccessToken(token: string, secret: string): AccessTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = b64url(hmac(secret, `${header}.${body}`));
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64').toString('utf8')) as AccessTokenPayload;
    if (typeof payload.exp !== 'number' || payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!payload.sub || !payload.sid) return null;
    return payload;
  } catch {
    return null;
  }
}
