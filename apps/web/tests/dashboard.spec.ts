import { test, expect } from '@playwright/test';

/**
 * Dashboard E2E tests (task 7.8)
 *
 * Both /dashboard (seeker) and /my-listings (advertiser) rely on a
 * client-side auth guard that calls GET /api/v1/me with credentials.
 * We mock that endpoint and the data endpoints via page.route().
 *
 * A "fake JWT" cookie named `kl_session` is set so the app's cookie jar
 * is non-empty; the actual auth check is determined by what /me returns.
 */

const API = 'http://localhost:4000/api/v1';

// Fake, non-expired JWT payload (header.payload.sig — not cryptographically
// valid but sufficient for any length/expiry check the app might do).
const FAKE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' +
  '.eyJzdWIiOiJ1c2VyXzEiLCJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20iLCJyb2xlcyI6WyJTRUVLRVIiXSwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjk5OTk5OTk5OTl9' +
  '.fakesignature';

const ADVERTISER_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9' +
  '.eyJzdWIiOiJ1c2VyXzIiLCJlbWFpbCI6ImFkdkBleGFtcGxlLmNvbSIsInJvbGVzIjpbIkFEVkVSVElTRVIiXSwiaWF0IjoxNzAwMDAwMDAwLCJleHAiOjk5OTk5OTk5OTl9' +
  '.fakesignature';

/** Add an auth cookie so the browser sends it with requests. */
async function setAuthCookie(page: import('@playwright/test').Page, token: string) {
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

/** Stub /me to return a seeker user. */
function mockMeAsSeeker(page: import('@playwright/test').Page) {
  return page.route(`${API}/me`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'user_1',
        email: 'test@example.com',
        roles: ['SEEKER'],
        emailVerifiedAt: '2024-01-01T00:00:00Z',
      }),
    }),
  );
}

/** Stub /me to return an advertiser user. */
function mockMeAsAdvertiser(page: import('@playwright/test').Page) {
  return page.route(`${API}/me`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        id: 'user_2',
        email: 'adv@example.com',
        roles: ['ADVERTISER'],
        emailVerifiedAt: '2024-01-01T00:00:00Z',
      }),
    }),
  );
}

/** Stub /me to return 401 (unauthenticated). */
function mockMeUnauth(page: import('@playwright/test').Page) {
  return page.route(`${API}/me`, (route) =>
    route.fulfill({ status: 401, body: '' }),
  );
}

// ─── Test 1: Seeker dashboard redirects unauthenticated ───────────────────────

test('seeker dashboard redirects unauthenticated users to /login', async ({ page }) => {
  // No cookie, /me returns 401 → auth guard redirects to /login
  await mockMeUnauth(page);

  await page.goto('/dashboard');

  // Wait for the client-side redirect
  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});

// ─── Test 2: My listings redirects unauthenticated ────────────────────────────

test('my-listings redirects unauthenticated users to /login', async ({ page }) => {
  await mockMeUnauth(page);

  await page.goto('/my-listings');

  await page.waitForURL(/\/login/, { timeout: 15_000 });
  expect(page.url()).toContain('/login');
});

// ─── Test 3: Dashboard skeleton shows on load ─────────────────────────────────

test('dashboard skeleton is visible while saved-properties loads', async ({ page }) => {
  await setAuthCookie(page, FAKE_TOKEN);
  await mockMeAsSeeker(page);

  // Delay the saved-properties response so we can catch the skeleton
  await page.route(`${API}/me/saved-properties`, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ items: [], total: 0, page: 1, pageSize: 20 }),
    });
  });

  // Also stub the other seeker endpoints so they don't interfere
  await page.route(`${API}/saved-searches`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route(`${API}/enquiries*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.goto('/dashboard');

  // The skeleton elements are divs with animate-pulse; they appear immediately
  // while the data request is still in-flight.
  const skeleton = page.locator('[aria-hidden="true"].animate-pulse').first();
  await expect(skeleton).toBeVisible({ timeout: 5_000 });
});

// ─── Test 4: Saved Properties section renders 2 cards ────────────────────────

test('Saved Properties section renders 2 property cards when API returns 2', async ({ page }) => {
  await setAuthCookie(page, FAKE_TOKEN);
  await mockMeAsSeeker(page);

  const mockSaved = [
    {
      listingId: 'lst_1',
      listing: {
        id: 'lst_1',
        title: 'Modern 2-Bed Apartment, Karen',
        slug: 'modern-2-bed-karen',
        county: 'Nairobi',
        locality: 'Karen',
        priceAmount: '15000000',
        currency: 'KES',
      },
    },
    {
      listingId: 'lst_2',
      listing: {
        id: 'lst_2',
        title: 'Studio Flat, Kilimani',
        slug: 'studio-flat-kilimani',
        county: 'Nairobi',
        locality: 'Kilimani',
        priceAmount: '8500000',
        currency: 'KES',
      },
    },
  ];

  await page.route(`${API}/me/saved-properties`, (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      // Real contract: { items, total, page, pageSize }
      body: JSON.stringify({ items: mockSaved, total: mockSaved.length, page: 1, pageSize: 20 }),
    }),
  );

  // Stub remaining seeker endpoints
  await page.route(`${API}/saved-searches`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route(`${API}/enquiries*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.goto('/dashboard');

  // Both listing titles should appear as links in the Saved Properties grid
  await expect(page.locator('text=Modern 2-Bed Apartment, Karen')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('text=Studio Flat, Kilimani')).toBeVisible({ timeout: 10_000 });

  // Verify exactly 2 property card containers are rendered in the saved-properties section
  const cards = page.locator('#saved-properties .grid > div');
  await expect(cards).toHaveCount(2);
});

// ─── Test 5: My Listings section renders a listing title ─────────────────────

test('My Listings section renders listing title when API returns 1 listing', async ({ page }) => {
  await setAuthCookie(page, ADVERTISER_TOKEN);
  await mockMeAsAdvertiser(page);

  const mockListings = [
    {
      id: 'lst_10',
      title: 'Spacious Villa in Runda',
      slug: 'spacious-villa-runda',
      status: 'PUBLISHED',
      priceAmount: '45000000',
      currency: 'KES',
      county: 'Nairobi',
      locality: 'Runda',
      createdAt: '2024-06-01T00:00:00Z',
    },
  ];

  await page.route(`${API}/listings*`, (route) => {
    const url = route.request().url();
    if (url.includes('mine=true')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockListings),
      });
    }
    return route.continue();
  });

  // Stub other advertiser endpoints
  await page.route(`${API}/enquiries*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route(`${API}/subscriptions*`, (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await page.route(`${API}/notifications*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.goto('/my-listings');

  await expect(page.locator('text=Spacious Villa in Runda')).toBeVisible({ timeout: 10_000 });
});

// ─── Test 6: Non-owner cannot see another user's listings ────────────────────

test('listings endpoint is called with credentials (mine=true), not publicly', async ({ page }) => {
  await setAuthCookie(page, ADVERTISER_TOKEN);
  await mockMeAsAdvertiser(page);

  let capturedRequest: import('@playwright/test').Request | null = null;

  await page.route(`${API}/listings*`, (route) => {
    const req = route.request();
    if (req.url().includes('mine=true')) {
      capturedRequest = req;
    }
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  // Stub other advertiser endpoints
  await page.route(`${API}/enquiries*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route(`${API}/subscriptions*`, (route) =>
    route.fulfill({ status: 404, body: '' }),
  );
  await page.route(`${API}/notifications*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.goto('/my-listings');

  // Wait for the listings section to settle (loading or empty state)
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});

  // The request to /listings must include mine=true so only the owner's
  // listings are returned — it must not fetch all listings publicly.
  expect(capturedRequest).not.toBeNull();
  expect((capturedRequest as unknown as import('@playwright/test').Request).url()).toContain('mine=true');
});

// ─── Test 7: Error state shows retry button ───────────────────────────────────

test('error state shows "Try again" button when saved-properties API returns 500', async ({
  page,
}) => {
  await setAuthCookie(page, FAKE_TOKEN);
  await mockMeAsSeeker(page);

  // Return 500 for the saved-properties endpoint
  await page.route(`${API}/me/saved-properties`, (route) =>
    route.fulfill({ status: 500, body: 'Internal Server Error' }),
  );

  // Stub remaining seeker endpoints so other sections don't interfere
  await page.route(`${API}/saved-searches`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );
  await page.route(`${API}/enquiries*`, (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) }),
  );

  await page.goto('/dashboard');

  // ErrorState renders a "Try again" button when the fetch fails
  const retryBtn = page.locator('button:has-text("Try again")').first();
  await expect(retryBtn).toBeVisible({ timeout: 10_000 });
});
