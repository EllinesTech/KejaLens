import { test, expect } from '@playwright/test';

/**
 * SEO smoke tests (task 15.12)
 *
 * These tests run against a pre-built Next.js static export or a live server.
 * The slug used here maps to a static catalogue entry that is always present.
 */

const TEST_SLUG = '3bed-westlands-nairobi';

// 1. Server-rendered HTML contains the listing title on the detail page
test('detail page HTML contains listing title', async ({ page }) => {
  await page.goto(`/properties/${TEST_SLUG}`);

  // The listing title must appear in the page content
  await expect(page.locator('h1').first()).toBeVisible();

  // The page title should contain "Westlands" (part of the listing title)
  await expect(page).toHaveTitle(/Westlands/i);
});

// 2. Canonical link tag is present on the homepage
test('canonical link tag present on homepage', async ({ page }) => {
  await page.goto('/');

  // Check for a <link rel="canonical"> in the document head
  const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
  expect(canonical).not.toBeNull();
  expect(canonical).toBeTruthy();
  // The canonical URL should point to the homepage
  expect(canonical).toMatch(/kejalens\.ellines\.co\.ke\/?$/);
});

// 3. GET /sitemap.xml returns 200
test('GET /sitemap.xml returns 200', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.status()).toBe(200);
});
