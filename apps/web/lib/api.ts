import { getEnv } from './env';
import type { ZodType } from 'zod';

/**
 * Server-side API client.
 * Builds URL from NEXT_PUBLIC_API_URL and optionally forwards the session cookie.
 */
export async function apiClient(
  path: string,
  options?: RequestInit & { sessionCookie?: string },
): Promise<Response> {
  const { sessionCookie, ...fetchOptions } = options ?? {};
  const baseUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  const url = `${baseUrl}${path}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(fetchOptions.headers as Record<string, string> | undefined),
  };

  if (sessionCookie) {
    headers['Cookie'] = `kejalens_session=${sessionCookie}`;
  }

  return fetch(url, { ...fetchOptions, headers });
}

/**
 * Fetch and parse JSON from the API, returning null on any error (fail-closed).
 */
export async function fetchJson<T>(
  path: string,
  schema: ZodType<T>,
  options?: RequestInit & { sessionCookie?: string },
): Promise<T | null> {
  try {
    const res = await apiClient(path, options);
    if (!res.ok) return null;
    const data = await res.json();
    const parsed = schema.safeParse(data);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
