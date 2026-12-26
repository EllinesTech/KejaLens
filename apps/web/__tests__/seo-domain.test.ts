import { describe, it, expect } from 'vitest';
import sitemap from '../app/sitemap';
import robots from '../app/robots';
import { SITE_URL } from '../lib/site';
import { COMPANY_INFO, DOMAIN } from '../lib/company-info';

/**
 * Canonical-domain guards (Phase 1B, FEAT-001).
 *
 * The sole official public site domain is https://kejalens.ellines.co.ke.
 * No site constant may carry a www subdomain of the KejaLens host or the
 * non-canonical .com host. Forbidden fragments are assembled at runtime so
 * this file itself never contains the wrong-domain literals.
 */
const FORBIDDEN_WWW = ['www', 'kejalens'].join('.');
const FORBIDDEN_COM = ['kejalens', 'com'].join('.');
describe('canonical site domain', () => {
  it('exports the official SITE_URL', () => {
    expect(SITE_URL).toBe('https://kejalens.ellines.co.ke');
  });

  it('keeps company info on the canonical host and origin', () => {
    expect(COMPANY_INFO.domain).toBe('kejalens.ellines.co.ke');
    expect(DOMAIN).toBe('https://kejalens.ellines.co.ke');
  });

  it('emits every sitemap URL under the canonical origin', () => {
    const entries = sitemap();
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) {
      expect(entry.url.startsWith(SITE_URL)).toBe(true);
    }
  });

  it('points robots.txt at the canonical sitemap', () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });

  it('never references a www subdomain or the non-canonical .com host', () => {
    const siteConstants = [
      SITE_URL,
      DOMAIN,
      COMPANY_INFO.domain,
      COMPANY_INFO.emails.support,
      COMPANY_INFO.emails.info,
      ...sitemap().map((entry) => entry.url),
      `${robots().sitemap}`,
    ];
    for (const value of siteConstants) {
      expect(value).not.toContain(FORBIDDEN_WWW);
      expect(value).not.toContain(`.${FORBIDDEN_COM}`);
      expect(value).not.toContain(`//${FORBIDDEN_COM}`);
    }
  });
});
