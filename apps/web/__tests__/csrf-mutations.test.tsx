/**
 * DEF-002 / FEAT-003 — mutation-flow CSRF tests at the component boundary.
 *
 * Mounts real components/pages (SaveButton, the mobile navigation drawer's
 * logout flow, the verification upload page and the saved-searches page)
 * against a stubbed global fetch whose
 * GET /csrf-token answers a fixed token, and asserts the actual outgoing
 * requests: mutations carry X-CSRF-Token equal to the issued token with
 * credentials included, the multipart documents upload posts the FormData
 * body with no frontend-set Content-Type (browser boundary preserved), the
 * saved-search DELETE carries the header, and a plain GET carries none.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Module mocks (must precede importing the modules under test)
// ---------------------------------------------------------------------------

vi.mock('../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1' }),
}));

const authState = vi.hoisted(() => ({
  user: null as null | { id: string; email: string; roles: string[] },
}));

// Captured side effects of the mounted components: router pushes and auth
// refreshes, so logout tests can assert session cleanup and navigation.
const navSpies = vi.hoisted(() => ({
  pushes: [] as unknown[][],
  refreshes: 0,
}));

vi.mock('../lib/auth-context', () => ({
  useAuth: () => ({
    user: authState.user,
    isLoading: false,
    refresh: () => {
      navSpies.refreshes += 1;
    },
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: (...args: unknown[]) => {
      navSpies.pushes.push(args);
    },
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next/image', () => ({
  __esModule: true,
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...(props as Record<string, unknown>)} />
  ),
}));

vi.mock('next/link', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

vi.mock('../components/layout/Navbar', () => ({ Navbar: () => null }));
vi.mock('../components/layout/Footer', () => ({ Footer: () => null }));

// ---------------------------------------------------------------------------
// Imports under test (after mocks are set up). lib/api-client itself is NOT
// mocked — the real client runs against the stubbed fetch below.
// ---------------------------------------------------------------------------
import { SaveButton } from '../components/property/SaveButton';
import { MobileNav } from '../components/layout/MobileNav';
import VerificationPage from '../app/account/verification/page';
import SavedSearchesPage from '../app/account/searches/page';
import { apiFetch, resetCsrfTokenForTests } from '../lib/api-client';

const BASE = 'http://localhost:4000/api/v1';
const TOKEN_URL = `${BASE}/csrf-token`;
const FIXED_TOKEN = 'fixedcsrf';

type StubResponse = {
  ok: boolean;
  status: number;
  clone: () => StubResponse;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
};

function makeResponse(body: unknown, status = 200): StubResponse {
  const res: StubResponse = {
    ok: status >= 200 && status < 300,
    status,
    clone: () => res,
    json: async () => body,
    text: async () => '',
  };
  return res;
}

/**
 * Stubs global fetch: /csrf-token always answers the fixed token; every other
 * URL is answered from the per-test route map (default `{}`), so reads used by
 * the mounted pages resolve harmlessly.
 */
function stubFetch(routes: Record<string, unknown> = {}) {
  const fn = vi.fn((url: string, _init?: RequestInit): Promise<StubResponse> => {
    if (url === TOKEN_URL) return Promise.resolve(makeResponse({ csrfToken: FIXED_TOKEN }));
    if (url in routes) {
      const value = routes[url];
      // A route may declare a non-2xx status with `{ __status, __body }` so
      // API-error regressions can be expressed per URL.
      if (
        typeof value === 'object' &&
        value !== null &&
        '__status' in (value as Record<string, unknown>)
      ) {
        const stub = value as { __status: number; __body?: unknown };
        return Promise.resolve(makeResponse(stub.__body ?? {}, stub.__status));
      }
      return Promise.resolve(makeResponse(value));
    }
    return Promise.resolve(makeResponse({}));
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

type FetchCall = [string, RequestInit | undefined];

function callsOf(fn: ReturnType<typeof stubFetch>): FetchCall[] {
  return fn.mock.calls.map((call) => [String(call[0]), call[1]] as FetchCall);
}

function headersOf(call: FetchCall): Record<string, string> {
  return (call[1]?.headers ?? {}) as Record<string, string>;
}

function hasHeader(headers: Record<string, string>, name: string): boolean {
  return Object.keys(headers).some((key) => key.toLowerCase() === name.toLowerCase());
}

beforeEach(() => {
  resetCsrfTokenForTests();
  authState.user = { id: 'u1', email: 'test@test.com', roles: ['USER'] };
  navSpies.pushes.length = 0;
  navSpies.refreshes = 0;
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// ---------------------------------------------------------------------------
// SaveButton — real saved-properties API contract
//   GET    /me/saved-properties                → { items, total, page, pageSize }
//   POST   /me/saved-properties/:listingId     → save (no body, CSRF required)
//   DELETE /me/saved-properties/:listingId     → unsave (no body, CSRF required)
// ---------------------------------------------------------------------------
describe('SaveButton mutation carries the CSRF token against the real endpoints', () => {
  const SAVED_LIST_URL = `${BASE}/me/saved-properties`;
  const LISTING_URL = `${BASE}/me/saved-properties/listing-1`;

  it('checks saved state with a headerless GET, then saves via POST /me/saved-properties/:listingId with the token and no body', async () => {
    const fn = stubFetch({ [SAVED_LIST_URL]: { items: [], total: 0, page: 1, pageSize: 20 } });

    render(<SaveButton listingId="listing-1" slug="kileleshwa-flat" />);

    const save = await screen.findByRole('button', { name: /save this property/i });
    await userEvent.click(save);

    await waitFor(() => {
      expect(callsOf(fn).some(([url]) => url === LISTING_URL)).toBe(true);
    });

    const calls = callsOf(fn);

    // The initial state check is the real read endpoint and carries no CSRF
    // plumbing (safe method).
    const readCalls = calls.filter(([url]) => url === SAVED_LIST_URL);
    expect(readCalls).toHaveLength(1);
    expect(readCalls[0][1]?.method ?? 'GET').toBe('GET');
    expect(hasHeader(headersOf(readCalls[0]), 'X-CSRF-Token')).toBe(false);

    // The save mutation targets the per-listing route with the token attached.
    const mutationCalls = calls.filter(([url, init]) => url === LISTING_URL && init?.method === 'POST');
    expect(mutationCalls).toHaveLength(1);

    const mutation = mutationCalls[0];
    expect(mutation[1]?.credentials).toBe('include');
    expect(headersOf(mutation)['X-CSRF-Token']).toBe(FIXED_TOKEN);
    expect(mutation[1]?.body).toBeUndefined();

    const tokenCalls = calls.filter(([url]) => url === TOKEN_URL);
    expect(tokenCalls).toHaveLength(1);
    // Token acquisition precedes the mutation request.
    expect(calls.findIndex(([url]) => url === TOKEN_URL)).toBeLessThan(
      calls.findIndex(([url]) => url === LISTING_URL),
    );

    // No request ever targeted the fictional top-level /saved-properties route.
    expect(calls.some(([url]) => url === `${BASE}/saved-properties`)).toBe(false);
  });

  it('un-saves an already-saved listing via DELETE /me/saved-properties/:listingId with the token and no body', async () => {
    const fn = stubFetch({
      [SAVED_LIST_URL]: { items: [{ listingId: 'listing-1' }], total: 1, page: 1, pageSize: 20 },
      [LISTING_URL]: { message: 'Removed' },
    });

    render(<SaveButton listingId="listing-1" slug="kileleshwa-flat" />);

    const unsave = await screen.findByRole('button', { name: /unsave this property/i });
    expect(unsave.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(unsave);

    await waitFor(() => {
      expect(callsOf(fn).some(([url]) => url === LISTING_URL)).toBe(true);
    });

    const calls = callsOf(fn);
    const mutationCalls = calls.filter(
      ([url, init]) => url === LISTING_URL && init?.method === 'DELETE',
    );
    expect(mutationCalls).toHaveLength(1);

    const mutation = mutationCalls[0];
    expect(mutation[1]?.credentials).toBe('include');
    expect(headersOf(mutation)['X-CSRF-Token']).toBe(FIXED_TOKEN);
    expect(mutation[1]?.body).toBeUndefined();
  });

  it('reverts the optimistic save when the POST answers a server error', async () => {
    const fn = stubFetch({
      [SAVED_LIST_URL]: { items: [], total: 0, page: 1, pageSize: 20 },
      [LISTING_URL]: { __status: 500, __body: { message: 'Internal Server Error' } },
    });

    render(<SaveButton listingId="listing-1" slug="kileleshwa-flat" />);

    const save = await screen.findByRole('button', { name: /save this property/i });
    await userEvent.click(save);

    const reverted = await screen.findByRole('button', { name: /save this property/i });
    await waitFor(() => {
      expect(reverted.getAttribute('aria-pressed')).toBe('false');
    });
    // Only the POST mutation was attempted; no compensating DELETE was issued.
    const calls = callsOf(fn);
    expect(calls.filter(([url, init]) => url === LISTING_URL && init?.method === 'DELETE')).toHaveLength(0);
  });

  it('reverts the optimistic un-save when the DELETE answers a server error', async () => {
    const fn = stubFetch({
      [SAVED_LIST_URL]: { items: [{ listingId: 'listing-1' }], total: 1, page: 1, pageSize: 20 },
      [LISTING_URL]: { __status: 500, __body: { message: 'Internal Server Error' } },
    });

    render(<SaveButton listingId="listing-1" slug="kileleshwa-flat" />);

    const unsave = await screen.findByRole('button', { name: /unsave this property/i });
    await userEvent.click(unsave);

    const stillSaved = await screen.findByRole('button', { name: /unsave this property/i });
    await waitFor(() => {
      expect(stillSaved.getAttribute('aria-pressed')).toBe('true');
    });
    // Only the DELETE mutation was attempted; no compensating POST was issued.
    const calls = callsOf(fn);
    expect(calls.filter(([url, init]) => url === LISTING_URL && init?.method === 'POST')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Verification page — multipart documents upload + JSON submit
// ---------------------------------------------------------------------------
describe('Verification page upload mutations', () => {
  it('posts the FormData body without a Content-Type header while carrying the CSRF token', async () => {
    const fn = stubFetch({
      [`${BASE}/verification/documents`]: { documentIds: ['doc-1'] },
      [`${BASE}/me/verification/submit`]: { status: 'PENDING' },
    });

    const { container } = render(<VerificationPage />);

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement | null;
    expect(fileInput).not.toBeNull();
    const file = new File(['document-bytes'], 'id-document.pdf', { type: 'application/pdf' });
    await userEvent.upload(fileInput!, file);

    await userEvent.click(screen.getByRole('button', { name: /submit for verification/i }));

    const calls = callsOf(fn);

    const documentsCall = calls.find(([url]) => url === `${BASE}/verification/documents`);
    expect(documentsCall).toBeDefined();
    expect(documentsCall?.[1]?.method).toBe('POST');
    expect(documentsCall?.[1]?.body).toBeInstanceOf(FormData);
    expect(hasHeader(headersOf(documentsCall!), 'Content-Type')).toBe(false);
    expect(headersOf(documentsCall!)['X-CSRF-Token']).toBe(FIXED_TOKEN);

    const submitCall = calls.find(([url]) => url === `${BASE}/me/verification/submit`);
    expect(submitCall).toBeDefined();
    expect(submitCall?.[1]?.method).toBe('POST');
    expect(headersOf(submitCall!)['Content-Type']).toBe('application/json');
    expect(headersOf(submitCall!)['X-CSRF-Token']).toBe(FIXED_TOKEN);
    expect(String(submitCall?.[1]?.body)).toContain('documentIds');
  });
});

// ---------------------------------------------------------------------------
// Saved searches page — DELETE /me/saved-searches/:id
// ---------------------------------------------------------------------------
describe('Saved searches delete mutation carries the CSRF token', () => {
  it('issues the DELETE with the X-CSRF-Token header', async () => {
    const fn = stubFetch({
      [`${BASE}/me/saved-searches`]: [
        {
          id: 'ss-1',
          criteria: { county: 'Nairobi' },
          alertEnabled: false,
          createdAt: '2024-01-01T00:00:00.000Z',
        },
      ],
    });

    render(<SavedSearchesPage />);

    const deleteButton = await screen.findByRole('button', {
      name: 'Delete search "county: Nairobi"',
    });
    await userEvent.click(deleteButton);

    await waitFor(() => {
      expect(
        callsOf(fn).some(([url]) => url === `${BASE}/me/saved-searches/ss-1`),
      ).toBe(true);
    });

    const deleteCall = callsOf(fn).find(
      ([url]) => url === `${BASE}/me/saved-searches/ss-1`,
    ) as FetchCall;
    expect(deleteCall[1]?.method).toBe('DELETE');
    expect(headersOf(deleteCall)['X-CSRF-Token']).toBe(FIXED_TOKEN);
  });
});

// ---------------------------------------------------------------------------
// Plain GET — no token acquisition, no CSRF header
// ---------------------------------------------------------------------------
describe('Plain GET requests stay free of CSRF plumbing', () => {
  it('fetches /me without an X-CSRF-Token header and without touching /csrf-token', async () => {
    const fn = stubFetch({ [`${BASE}/me`]: { id: 'u1', email: 'test@test.com' } });

    const res = await apiFetch('/me', {});
    expect(res.ok).toBe(true);

    const calls = callsOf(fn);
    expect(calls).toHaveLength(1);
    expect(calls[0][0]).toBe(`${BASE}/me`);
    expect(calls[0][1]?.credentials).toBe('include');
    expect(hasHeader(headersOf(calls[0]), 'X-CSRF-Token')).toBe(false);
    expect(calls.some(([url]) => url === TOKEN_URL)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// MobileNav drawer logout — POST /auth/logout (final DEF-002 migration)
// ---------------------------------------------------------------------------
describe('MobileNav logout mutation carries the CSRF token', () => {
  const openDrawerAndSignOut = async () => {
    render(<MobileNav />);
    // Open the drawer so the account disclosure's logout button is the user-
    // reachable control, then activate it exactly once (no double submits).
    await userEvent.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));
    const logout = await screen.findByRole('button', { name: 'Log Out' });
    await userEvent.click(logout);
  };

  it('posts /auth/logout once, credentialed, with the issued token, then refreshes session state and navigates home', async () => {
    const fn = stubFetch({ [`${BASE}/auth/logout`]: { success: true } });

    await openDrawerAndSignOut();

    await waitFor(() => {
      expect(
        callsOf(fn).some(([url]) => url === `${BASE}/auth/logout`),
      ).toBe(true);
    });

    const calls = callsOf(fn);
    const logoutCalls = calls.filter(([url]) => url === `${BASE}/auth/logout`);
    // Exactly one logout request per user action — no duplicates.
    expect(logoutCalls).toHaveLength(1);

    const logout = logoutCalls[0];
    expect(logout[1]?.method).toBe('POST');
    expect(logout[1]?.credentials).toBe('include');
    expect(headersOf(logout)['X-CSRF-Token']).toBe(FIXED_TOKEN);

    // CSRF token acquired exactly once, strictly before the mutation.
    const tokenCalls = calls.filter(([url]) => url === TOKEN_URL);
    expect(tokenCalls).toHaveLength(1);
    expect(calls.findIndex(([url]) => url === TOKEN_URL)).toBeLessThan(
      calls.findIndex(([url]) => url === `${BASE}/auth/logout`),
    );

    // Session state is refreshed and the user is routed home.
    await waitFor(() => {
      expect(navSpies.refreshes).toBeGreaterThan(0);
      expect(navSpies.pushes.some((args) => args[0] === '/')).toBe(true);
    });
  });

  it('still refreshes session state and navigates home when the logout request cannot be issued', async () => {
    // Token endpoint answers a non-2xx: apiFetch rejects, and MobileNav's
    // best-effort handler must proceed with cleanup and navigation.
    const fn = vi.fn((url: string): Promise<StubResponse> => {
      if (url === TOKEN_URL) {
        return Promise.resolve(makeResponse({ csrfToken: null }, 503));
      }
      return Promise.resolve(makeResponse({}));
    });
    vi.stubGlobal('fetch', fn);

    await openDrawerAndSignOut();

    await waitFor(() => {
      expect(navSpies.refreshes).toBeGreaterThan(0);
      expect(navSpies.pushes.some((args) => args[0] === '/')).toBe(true);
    });

    // No logout request ever left without a CSRF token attached.
    const calls = callsOf(fn);
    expect(calls.some(([url]) => url === `${BASE}/auth/logout`)).toBe(false);
  });
});
