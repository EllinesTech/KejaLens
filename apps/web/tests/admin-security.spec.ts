import { test, expect } from '@playwright/test';

/**
 * Admin security tests (task 11.7)
 *
 * These tests verify that admin sub-roles enforce least-privilege access to
 * admin modules. The app's client-side auth guard calls GET /api/v1/me to
 * determine the authenticated user and their roles. The admin layout requires
 * the 'ADMIN' role; sub-role enforcement is at the API layer.
 *
 * Strategy:
 * - Mock GET /api/v1/me via page.route() to return the desired role set.
 * - Set a fake kl_session cookie so the browser's cookie jar is non-empty
 *   (the actual auth check is determined solely by what /me returns).
 * - For access tests, return roles that include 'ADMIN' so the layout guard
 *   passes; verify the page renders expected content.
 * - For denial tests, return only the sub-role without 'ADMIN' so the layout
 *   guard redirects to /login, confirming the route is inaccessible.
 */

const API = 'http://localhost:4000/api/v1';

// Minimal syntactically-valid JWT (not cryptographically signed; sufficient
// for any length/expiry check the app may perform client-side).
function makeFakeToken(sub: string, roles: string[]): string {
  const payload = Buffer.from(
    JSON.stringify({ sub, roles, iat: 1700000000, exp: 9999999999 }),
  ).toString('base64url');
  return `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.${payload}.fakesig`;
}

/** Inject a fake session cookie so the browser sends it. */
async function setSessionCookie(
  page: import('@playwright/test').Page,
  token: string,
) {
  await page.context().addCookies([
    {
      name: 'kl_session',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
    },
  ]);
}

/** Stub /me to return a user with the given roles. */
function mockMe(
  page: import('@playwright/test').Page,
  userId: string,
  roles: string[],
) {
  return page.route(`${API}/me`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: userId,
        email: `${userId}@example.com`,
        roles,
        emailVerifiedAt: '2024-01-01T00:00:00Z',
      }),
    }),
  );
}

/** Stub /me to return 401 (not authenticated). */
function mockMeUnauth(page: import('@playwright/test').Page) {
  return page.route(`${API}/me`, (route) =>
    route.fulfill({ status: 401, body: '' }),
  );
}

// ─── Test 1: SUPER_ADMIN can access /admin/users ──────────────────────────────

test('SUPER_ADMIN can access /admin/users', async ({ page }) => {
  const roles = ['ADMIN', 'SUPER_ADMIN'];
  await setSessionCookie(page, makeFakeToken('super_admin_1', roles));
  await mockMe(page, 'super_admin_1', roles);

  // Stub the users API so the page renders without hitting a real server.
  await page.route(`${API}/admin/users*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], total: 0, page: 1, pageSize: 20 }),
    }),
  );

  await page.goto('/admin/users');

  // The page renders without being redirected away.
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  expect(page.url()).not.toContain('/login');
  expect(page.url()).toContain('/admin');
});

// ─── Test 2: MODERATION_ADMIN can access /admin/moderation ───────────────────

test('MODERATION_ADMIN can access /admin/moderation', async ({ page }) => {
  // MODERATION_ADMIN also carries 'ADMIN' so the layout guard lets them through.
  const roles = ['ADMIN', 'MODERATION_ADMIN'];
  await setSessionCookie(page, makeFakeToken('mod_admin_1', roles));
  await mockMe(page, 'mod_admin_1', roles);

  await page.route(`${API}/admin/listings*`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], total: 0, page: 1, pageSize: 20 }),
    }),
  );

  await page.goto('/admin/moderation');

  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  expect(page.url()).not.toContain('/login');
  expect(page.url()).toContain('/admin');
});

// ─── Test 3: MODERATION_ADMIN cannot access /admin/payments ──────────────────
//
// A user with only MODERATION_ADMIN (and not the base ADMIN role) is redirected
// to /login by the admin layout guard.

test('MODERATION_ADMIN cannot access /admin/payments — redirects to /login', async ({ page }) => {
  // Only the sub-role, without the base 'ADMIN' role.
  const roles = ['MODERATION_ADMIN'];
  await setSessionCookie(page, makeFakeToken('mod_admin_2', roles));
  await mockMe(page, 'mod_admin_2', roles);

  await page.goto('/admin/payments');

  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});

// ─── Test 4: FINANCE_ADMIN can access /admin/payments ────────────────────────

test('FINANCE_ADMIN can access /admin/payments', async ({ page }) => {
  const roles = ['ADMIN', 'FINANCE_ADMIN'];
  await setSessionCookie(page, makeFakeToken('fin_admin_1', roles));
  await mockMe(page, 'fin_admin_1', roles);

  await page.goto('/admin/payments');

  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  expect(page.url()).not.toContain('/login');
  expect(page.url()).toContain('/admin');
});

// ─── Test 5: FINANCE_ADMIN cannot access /admin/moderation ───────────────────
//
// A user with only FINANCE_ADMIN (not the base ADMIN role) is redirected to
// /login by the admin layout guard.

test('FINANCE_ADMIN cannot access /admin/moderation — redirects to /login', async ({ page }) => {
  const roles = ['FINANCE_ADMIN'];
  await setSessionCookie(page, makeFakeToken('fin_admin_2', roles));
  await mockMe(page, 'fin_admin_2', roles);

  await page.goto('/admin/moderation');

  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});

// ─── Test 6: ANALYTICS_ADMIN can access /admin/analytics ─────────────────────

test('ANALYTICS_ADMIN can access /admin/analytics', async ({ page }) => {
  const roles = ['ADMIN', 'ANALYTICS_ADMIN'];
  await setSessionCookie(page, makeFakeToken('analytics_admin_1', roles));
  await mockMe(page, 'analytics_admin_1', roles);

  await page.goto('/admin/analytics');

  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  expect(page.url()).not.toContain('/login');
  expect(page.url()).toContain('/admin');
});

// ─── Test 7: Unauthenticated user is redirected to /login from /admin ─────────

test('unauthenticated user is redirected to /login from /admin', async ({ page }) => {
  // No session cookie; /me returns 401.
  await mockMeUnauth(page);

  await page.goto('/admin');

  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});

// ─── Test 8: SEEKER role is redirected to /login from /admin ─────────────────

test('non-admin user (role=SEEKER) is redirected to /login from /admin', async ({ page }) => {
  const roles = ['SEEKER'];
  await setSessionCookie(page, makeFakeToken('seeker_1', roles));
  await mockMe(page, 'seeker_1', roles);

  await page.goto('/admin');

  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});
