import { test, expect } from '@playwright/test';

/**
 * Property detail page — E2E tests (task 6.8)
 *
 * These tests run against a live (or pre-built) Next.js app.
 * The slug used here maps to a static catalogue entry that is always present.
 */

const TEST_SLUG = '3bed-westlands-nairobi';
const DETAIL_URL = `/properties/${TEST_SLUG}`;

// 1. Detail page renders
test('detail page renders title, price, and a spec field', async ({ page }) => {
  await page.goto(DETAIL_URL);

  // Page title contains property name
  await expect(page).toHaveTitle(/Westlands/i);

  // Price is visible
  await expect(page.locator('text=/KES/i').first()).toBeVisible();

  // At least one spec field (Bedrooms or Bathrooms) is visible
  const spec = page.locator('text=/Bedrooms|Bathrooms/i').first();
  await expect(spec).toBeVisible();
});

// 2. Structured data is present and valid
test('structured data script tag is present and contains a name field', async ({ page }) => {
  await page.goto(DETAIL_URL);

  const jsonLdContent = await page.locator('script[type="application/ld+json"]').textContent();
  expect(jsonLdContent).not.toBeNull();

  // JSON must parse without throwing
  const parsed = JSON.parse(jsonLdContent!);
  expect(parsed).toHaveProperty('name');
  expect(typeof parsed.name).toBe('string');
  expect(parsed.name.length).toBeGreaterThan(0);
});

// 3. 404 for an unknown slug
test('unknown slug shows not-found page or returns 404', async ({ page }) => {
  const response = await page.goto('/properties/this-slug-does-not-exist-xyz123');

  const is404 = response?.status() === 404;
  if (is404) {
    // Static export / server returns HTTP 404
    expect(response?.status()).toBe(404);
  } else {
    // Client-side not-found message rendered by Next.js App Router
    const notFound = page
      .locator('text=/not found|property not found|page not found/i')
      .first();
    await expect(notFound).toBeVisible({ timeout: 10_000 });
  }
});

// 4. Save button redirects unauthenticated users to /login
test('Save button redirects unauthenticated users to /login', async ({ page }) => {
  await page.goto(DETAIL_URL);

  // Find the Save button (aria-label "Save this property" or visible text "Save")
  const saveBtn = page.locator('[aria-label="Save this property"], button:has-text("Save")').first();
  await expect(saveBtn).toBeVisible();

  await saveBtn.click();

  // Should land on /login (with an optional ?next= query param)
  await page.waitForURL(/\/login/, { timeout: 10_000 });
  expect(page.url()).toContain('/login');
});

// 5. Report modal opens when the Report button is clicked
test('Report button opens the reason-selection modal', async ({ page }) => {
  await page.goto(DETAIL_URL);

  // Find the Report button — could be labelled "Report Property" or similar
  const reportBtn = page
    .locator(
      'button:has-text("Report"), [aria-label*="Report"], button:has-text("Report Property")',
    )
    .first();
  await expect(reportBtn).toBeVisible();

  await reportBtn.click();

  // Modal should contain a reason selector (select or radio group)
  const modal = page.locator('[role="dialog"]').first();
  await expect(modal).toBeVisible({ timeout: 5_000 });

  // The modal should contain a category/reason select or list
  const reasonField = modal.locator('select, [role="listbox"], [role="radio"]').first();
  await expect(reasonField).toBeVisible();
});
