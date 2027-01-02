/**
 * CSRF-aware browser API client — unit tests.
 *
 * Pins the contract of `lib/api-client.ts`: single-flight token acquisition
 * against `GET /csrf-token`, `X-CSRF-Token` attachment on mutating methods
 * only, credentialed requests, JSON `Content-Type` for string bodies and
 * none for FormData (multipart boundaries), and exactly one replay after
 * re-acquisition when the API answers a CSRF-flagged 401.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1' }),
}));

import { apiFetch, resetCsrfTokenForTests } from '../lib/api-client';

const TOKEN_URL = 'http://localhost:4000/api/v1/csrf-token';
const BASE = 'http://localhost:4000/api/v1';

type MockResponse = {
  ok: boolean;
  status: number;
  clone: () => MockResponse;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
};

function makeResponse(status: number, body: unknown): MockResponse {
  const res: MockResponse = {
    ok: status >= 200 && status < 300,
    status,
    clone: () => res,
    json: async () => body,
    text: async () => '',
  };
  return res;
}

function tokenResponse(token: string): MockResponse {
  return makeResponse(200, { csrfToken: token });
}

/**
 * Stubs global fetch with queues keyed by absolute URL. Each call to a URL
 * consumes the next planned response for that URL.
 */
function stubFetch(routes: Record<string, MockResponse[]>) {
  const queues = new Map(Object.entries(routes).map(([url, list]) => [url, [...list]]));
  const fn = vi.fn((url: string, _init?: RequestInit): Promise<MockResponse> => {
    const queue = queues.get(url);
    const res = queue?.shift();
    if (!res) throw new Error(`unexpected or exhausted fetch route: ${url}`);
    return Promise.resolve(res);
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

function callsOf(fn: ReturnType<typeof stubFetch>) {
  return fn.mock.calls.map(
    (call) => [call[0], call[1]] as [string, RequestInit | undefined],
  );
}

function headersOf(call: [string, RequestInit | undefined]): Record<string, string> {
  return (call[1]?.headers ?? {}) as Record<string, string>;
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  return Object.keys(headers).some((key) => key.toLowerCase() === name.toLowerCase());
}

beforeEach(() => {
  resetCsrfTokenForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiFetch — CSRF token acquisition and attachment', () => {
  it('acquires the token once for concurrent mutations and attaches it to each', async () => {
    const mutationResponse = makeResponse(200, { ok: true });
    const fn = stubFetch({
      [TOKEN_URL]: [tokenResponse('tok-concurrent')],
      [`${BASE}/auth/login`]: [mutationResponse, mutationResponse],
    });

    await Promise.all([
      apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'a@b.c' }) }),
      apiFetch('/auth/login', { method: 'POST', body: JSON.stringify({ email: 'd@e.f' }) }),
    ]);

    const calls = callsOf(fn);
    expect(calls).toHaveLength(3);

    const tokenCall = calls.find(([url]) => url === TOKEN_URL);
    expect(tokenCall).toBeDefined();
    expect(tokenCall?.[1]?.credentials).toBe('include');
    expect(calls.filter(([url]) => url === TOKEN_URL)).toHaveLength(1);

    const mutationCalls = calls.filter(([url]) => url === `${BASE}/auth/login`);
    expect(mutationCalls).toHaveLength(2);
    for (const call of mutationCalls) {
      expect(call[1]?.method).toBe('POST');
      expect(call[1]?.credentials).toBe('include');
      expect(headersOf(call)['X-CSRF-Token']).toBe('tok-concurrent');
    }
  });

  it('issues no token request and attaches no CSRF header on plain GETs', async () => {
    const fn = stubFetch({
      [`${BASE}/listings`]: [makeResponse(200, { items: [] })],
    });

    await apiFetch('/listings', {});

    const calls = callsOf(fn);
    expect(calls).toHaveLength(1);
    const [url, init] = calls[0];
    expect(url).toBe(`${BASE}/listings`);
    expect(init?.method ?? 'GET').toBe('GET');
    expect(hasHeader(headersOf(calls[0]), 'X-CSRF-Token')).toBe(false);
    expect(calls.some(([requested]) => requested === TOKEN_URL)).toBe(false);
  });

  it('re-acquires the token and replays exactly once after a CSRF-mismatch 401', async () => {
    const unauthorized = makeResponse(401, { message: 'CSRF token mismatch' });
    const replayed = makeResponse(200, { id: 'listing-1' });
    const fn = stubFetch({
      [TOKEN_URL]: [tokenResponse('tok-stale'), tokenResponse('tok-fresh')],
      [`${BASE}/listings`]: [unauthorized, replayed],
    });

    const res = await apiFetch('/listings', { method: 'POST', body: JSON.stringify({ title: 'x' }) });

    const calls = callsOf(fn);
    expect(calls).toHaveLength(4);

    const tokenUrls = calls.filter(([url]) => url === TOKEN_URL);
    expect(tokenUrls).toHaveLength(2);

    const mutationCalls = calls.filter(([url]) => url === `${BASE}/listings`);
    expect(mutationCalls).toHaveLength(2);
    expect(headersOf(mutationCalls[0])['X-CSRF-Token']).toBe('tok-stale');
    expect(headersOf(mutationCalls[1])['X-CSRF-Token']).toBe('tok-fresh');

    expect(res).toBe(replayed);
  });

  it('does not retry a 401 that is an authentication failure rather than a CSRF failure', async () => {
    const unauthorized = makeResponse(401, { message: 'Invalid credentials' });
    const fn = stubFetch({
      [TOKEN_URL]: [tokenResponse('tok-login')],
      [`${BASE}/auth/login`]: [unauthorized],
    });

    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'a@b.c', password: 'wrong' }),
    });

    const calls = callsOf(fn);
    expect(calls).toHaveLength(2);
    expect(calls.some(([url]) => url === TOKEN_URL)).toBe(true);
    expect(calls.filter(([url]) => url === `${BASE}/auth/login`)).toHaveLength(1);
    expect(res).toBe(unauthorized);
  });

  it('keeps multipart FormData requests free of a Content-Type header while attaching the CSRF token', async () => {
    const fn = stubFetch({
      [TOKEN_URL]: [tokenResponse('tok-upload')],
      [`${BASE}/verification/documents`]: [makeResponse(200, { ok: true })],
    });

    const form = new FormData();
    form.append('file', new Blob(['document']), 'document.pdf');

    await apiFetch('/verification/documents', { method: 'POST', body: form });

    const calls = callsOf(fn);
    const mutationCalls = calls.filter(([url]) => url === `${BASE}/verification/documents`);
    expect(mutationCalls).toHaveLength(1);
    const [url, init] = mutationCalls[0];
    expect(url).toBe(`${BASE}/verification/documents`);
    expect(init?.body).toBe(form);
    const headers = headersOf(mutationCalls[0]);
    expect(hasHeader(headers, 'Content-Type')).toBe(false);
    expect(headers['X-CSRF-Token']).toBe('tok-upload');
  });

  it('sets the JSON Content-Type for string bodies that do not supply one', async () => {
    const fn = stubFetch({
      [TOKEN_URL]: [tokenResponse('tok-json')],
      [`${BASE}/me/saved-searches`]: [makeResponse(201, { id: 'ss-1' })],
    });

    // Real mutation with a JSON body: POST /me/saved-searches { criteriaJson }.
    await apiFetch('/me/saved-searches', {
      method: 'POST',
      body: JSON.stringify({ criteriaJson: '{}' }),
    });

    const mutationCalls = callsOf(fn).filter(([url]) => url === `${BASE}/me/saved-searches`);
    expect(mutationCalls).toHaveLength(1);
    const headers = headersOf(mutationCalls[0]);
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['X-CSRF-Token']).toBe('tok-json');
  });
});
