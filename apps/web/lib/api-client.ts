import { getEnv } from './env';

/**
 * Browser-side API client with CSRF token handling.
 *
 * The API enforces double-submit-cookie CSRF protection: every mutating
 * request must carry an `X-CSRF-Token` header equal to the `csrf_token`
 * cookie value. The token is fetched from `GET /csrf-token` (the cookie
 * itself is HttpOnly, so the JSON body is the only readable copy), cached
 * module-wide, and re-acquired once when the API answers a 401 whose body
 * names a CSRF failure. All requests are credentialed so the session and
 * CSRF cookies reach the API cross-origin.
 */

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

let cachedToken: string | null = null;
let inflight: Promise<string> | null = null;

function apiBase(): string {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

function ensureCsrfToken(): Promise<string> {
  if (cachedToken) return Promise.resolve(cachedToken);
  if (inflight) return inflight;
  inflight = fetch(`${apiBase()}/csrf-token`, { credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) throw new Error('CSRF token unavailable');
      const data: unknown = await r.json();
      const token =
        typeof data === 'object' && data !== null ? (data as { csrfToken?: unknown }).csrfToken : null;
      if (typeof token !== 'string' || !token) throw new Error('CSRF token unavailable');
      cachedToken = token;
      return cachedToken;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

function normalizeHeaders(source?: HeadersInit): Record<string, string> {
  if (!source) return {};
  if (source instanceof Headers) return Object.fromEntries(source.entries());
  if (Array.isArray(source)) {
    const headers: Record<string, string> = {};
    for (const [name, value] of source as Array<[string, string]>) headers[name] = value;
    return headers;
  }
  return { ...(source as Record<string, string>) };
}

/**
 * Fetch wrapper for browser mutations and reads against the API.
 *
 * `path` is the route after `/api/v1` (e.g. '/auth/login'). The wrapper owns
 * the base URL, credentials, CSRF acquisition/header attachment and a single
 * replay after token re-acquisition on a CSRF-flagged 401. `Content-Type` is
 * set only for string bodies so browser-generated multipart boundaries stay
 * intact when the body is a FormData.
 */
export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  const url = `${apiBase()}${path}`;
  const method = (init?.method ?? 'GET').toUpperCase();
  const mutating = MUTATING.has(method);

  const buildHeaders = async (): Promise<Record<string, string>> => {
    const headers = normalizeHeaders(init?.headers);
    const hasContentType = Object.keys(headers).some((name) => name.toLowerCase() === 'content-type');
    if (typeof init?.body === 'string' && !hasContentType) {
      headers['Content-Type'] = 'application/json';
    }
    if (mutating) headers['X-CSRF-Token'] = await ensureCsrfToken();
    return headers;
  };

  const headers = await buildHeaders();
  const res = await fetch(url, { ...init, method, headers, credentials: 'include' });

  if (mutating && res.status === 401) {
    const payload: unknown = await res.clone().json().catch(() => null);
    const message =
      typeof payload === 'object' && payload !== null
        ? String((payload as { message?: unknown }).message ?? '')
        : '';
    if (message.toLowerCase().includes('csrf')) {
      cachedToken = null;
      const retryHeaders = await buildHeaders();
      return fetch(url, { ...init, method, headers: retryHeaders, credentials: 'include' });
    }
  }

  return res;
}

/** Clears the cached token and any in-flight acquisition (tests only). */
export function resetCsrfTokenForTests(): void {
  cachedToken = null;
  inflight = null;
}
