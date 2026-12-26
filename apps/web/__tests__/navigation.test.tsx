import fs from 'node:fs';
import path from 'node:path';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Navbar } from '../components/layout/Navbar';
import { MobileNav } from '../components/layout/MobileNav';
import {
  NAV_SECTIONS,
  NAV_ACTION_HREFS,
  collectNavLinks,
  formatSubCategoryLabel,
  hrefPathname,
} from '../lib/navigation';

// The header components read the current route client-side; stub the App
// Router hooks exactly as the existing page tests do.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// HeaderActions renders the Account dropdown only for authenticated users.
// Stub the auth context with a mutable user so one test can cover both states.
const authState = vi.hoisted(() => ({ user: null as null | { email: string } }));
vi.mock('../lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, isLoading: false, refresh: vi.fn() }),
}));

/** Sub-category labels required by Requirements 1.3–1.9, per top-level item. */
const EXPECTED_SECTION_LINKS: Record<string, string[]> = {
  Rent: [
    'Bedsitters', 'Studios', 'Apartments', 'Flats', 'Bungalows', 'Maisonettes',
    'Townhouses', 'Standalone Houses', 'Mansions', 'Villas',
    'Shared Accommodation', 'Student Accommodation', 'Serviced Apartments',
    'All Rentals',
  ],
  Buy: [
    'Apartments', 'Bedsitters and Studios', 'Bungalows', 'Maisonettes',
    'Townhouses', 'Standalone Houses', 'Mansions', 'Villas',
    'Gated Communities', 'Luxury Homes', 'New Homes', 'Off-plan Properties',
    'All Homes for Sale',
  ],
  'Short Stay': [
    'Holiday Homes', 'Furnished Apartments', 'Serviced Apartments', 'Villas',
    'Cottages', 'Lodges', 'Weekend Stays', 'Monthly Stays',
  ],
  Commercial: [
    'Offices', 'Shops', 'Retail Spaces', 'Warehouses', 'Godowns',
    'Industrial Properties', 'Hotels and Hospitality', 'Commercial Buildings',
    'Commercial Land',
  ],
  Land: [
    'Residential Plots', 'Agricultural Land', 'Commercial Land',
    'Development Land', 'Mixed-use Land',
  ],
  Developments: [
    'New Developments', 'Off-plan Projects', 'Apartments', 'Gated Communities',
    'Housing Estates', 'Developer Portfolios',
  ],
  Explore: [
    'Counties', 'Towns and Neighbourhoods', 'Property Guides',
    'Market Insights', 'Investment Guides',
  ],
};

/** Route base each section's sub-category links must stay within. */
const SECTION_BASES: Record<string, string> = {
  Rent: '/rent',
  Buy: '/buy',
  'Short Stay': '/short-stay',
  Commercial: '/commercial',
  Land: '/land',
  Developments: '/developments',
  Explore: '/explore',
};

const triggerFor = (id: string) =>
  document.getElementById(`nav-trigger-${id}`) as HTMLElement;

const panelFor = (id: string) =>
  document.getElementById(`nav-panel-${id}`) as HTMLElement;

const openPanel = (sectionId: string) => {
  fireEvent.click(triggerFor(sectionId));
};

describe('Navbar mega-menu', () => {
  it('renders a trigger with aria wiring for every top-level section', () => {
    render(<Navbar />);
    for (const section of NAV_SECTIONS) {
      const trigger = triggerFor(section.id);
      expect(trigger).not.toBeNull();
      expect(trigger.getAttribute('aria-haspopup')).toBe('true');
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.getAttribute('aria-controls')).toBe(`nav-panel-${section.id}`);
      const panel = panelFor(section.id);
      expect(panel).not.toBeNull();
      expect(panel.classList.contains('hidden')).toBe(true);
    }
  });

  it('shows a panel when its trigger is activated and updates aria-expanded', () => {
    render(<Navbar />);
    openPanel('rent');
    expect(panelFor('rent').classList.contains('hidden')).toBe(false);
    expect(triggerFor('rent').getAttribute('aria-expanded')).toBe('true');
  });

  it('closes one panel when another is opened (tap exclusivity)', () => {
    render(<Navbar />);
    openPanel('rent');
    openPanel('buy');
    expect(panelFor('rent').classList.contains('hidden')).toBe(true);
    expect(panelFor('buy').classList.contains('hidden')).toBe(false);
  });

  it('closes the open panel on Escape', () => {
    render(<Navbar />);
    openPanel('rent');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(panelFor('rent').classList.contains('hidden')).toBe(true);
  });

  it('renders every required sub-category link inside its own panel', () => {
    render(<Navbar />);
    for (const section of NAV_SECTIONS) {
      const panel = panelFor(section.id);
      const expectedLabels = EXPECTED_SECTION_LINKS[section.label];
      expect(expectedLabels, `no expected labels recorded for ${section.label}`).toBeDefined();
      for (const label of expectedLabels) {
        const link = within(panel).getByRole('link', { name: (n: string) => n === label });
        expect(link.getAttribute('href')).toMatch(/^\/[a-z-]/);
      }
    }
  });

  it('links sub-categories to the category route with a type query parameter', () => {
    render(<Navbar />);
    for (const section of NAV_SECTIONS) {
      const base = SECTION_BASES[section.label];
      const links = section.groups.flatMap((g) => g.links);
      for (const link of links) {
        const anchor = within(panelFor(section.id)).getByRole('link', {
          name: (n: string) => n === link.label,
        });
        if (base === '/explore') {
          // Explore deliberately points at content routes that exist today.
          expect(['/explore', '/how-it-works', '/about', '/developments']).toContain(
            hrefPathname(anchor.getAttribute('href') ?? ''),
          );
          continue;
        }
        // Commercial Land is a cross-category link: the type token lives in
        // the Land category's option list, so the href must target /land.
        if (link.label === 'Commercial Land') {
          expect(anchor.getAttribute('href')).toBe('/land?type=commercial-land');
          continue;
        }
        expect(anchor.getAttribute('href')).toMatch(
          new RegExp(`^${base}(\\?type=[a-z-]+)?$`),
        );
      }
    }
  });

  it('exposes the action-area links and nests Saved inside the Account dropdown', () => {
    authState.user = null;
    render(<Navbar />);
    for (const label of ['List Your Property', 'Register']) {
      expect(
        screen.getAllByRole('link', { name: (n: string) => n === label }).length,
      ).toBeGreaterThan(0);
    }

    // Authenticated header: the Account trigger appears and its panel nests Saved.
    authState.user = { email: 'agent@example.com' };
    render(<Navbar />);
    expect(
      screen.getAllByRole('button', { name: (n: string) => n === 'Account' }).length,
    ).toBeGreaterThan(0);
    const accountTrigger = triggerFor('account');
    expect(accountTrigger).not.toBeNull();
    expect(accountTrigger.getAttribute('aria-haspopup')).toBe('true');
    expect(accountTrigger.getAttribute('aria-controls')).toBe('nav-panel-account');
    const savedLink = within(panelFor('account')).getByRole('link', {
      name: (n: string) => n === 'Saved',
    });
    expect(savedLink.getAttribute('href')).toBe(NAV_ACTION_HREFS.savedProperties);
    authState.user = null;
  });
});

describe('MobileNav drawer', () => {
  const drawer = () => document.getElementById('mobile-nav-drawer') as HTMLElement;

  it('starts closed and opens via the hamburger button', () => {
    render(<MobileNav />);
    expect(drawer().classList.contains('hidden')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));
    expect(drawer().classList.contains('flex')).toBe(true);
    expect(drawer().classList.contains('hidden')).toBe(false);
  });

  it('expands one disclosure group at a time', () => {
    render(<MobileNav />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));

    const rentDetails = screen.getByTestId('mobile-section-rent');
    const shortStayDetails = screen.getByTestId('mobile-section-short-stay');
    fireEvent.click(within(rentDetails).getByText('Rent'));
    expect(rentDetails.hasAttribute('open')).toBe(true);
    expect(
      within(rentDetails).getByRole('link', { name: (n: string) => n === 'Bedsitters' }),
    ).not.toBeNull();

    fireEvent.click(within(shortStayDetails).getByText('Short Stay'));
    expect(shortStayDetails.hasAttribute('open')).toBe(true);
    expect(rentDetails.hasAttribute('open')).toBe(false);
    expect(
      within(shortStayDetails).getByRole('link', { name: (n: string) => n === 'Holiday Homes' }),
    ).not.toBeNull();
  });

  it('keeps CTAs reachable and Saved inside the Account disclosure', () => {
    render(<MobileNav />);
    fireEvent.click(screen.getByRole('button', { name: 'Toggle navigation menu' }));
    const drawerEl = drawer();
    for (const label of ['List Your Property', 'Sign Up']) {
      expect(
        within(drawerEl).getAllByRole('link', { name: (n: string) => n === label }).length,
      ).toBeGreaterThan(0);
    }
    const accountDetails = screen.getByTestId('mobile-section-account');
    const savedLink = within(accountDetails).getByRole('link', {
      name: (n: string) => n === 'Saved',
    });
    expect(savedLink.getAttribute('href')).toBe(NAV_ACTION_HREFS.savedProperties);
  });
});

describe('navigation data', () => {
  it('covers exactly the required top-level sections', () => {
    expect(NAV_SECTIONS.map((s) => s.label)).toEqual([
      'Rent', 'Buy', 'Short Stay', 'Commercial', 'Land', 'Developments', 'Explore',
    ]);
  });

  it('humanizes type query slugs for category page heroes', () => {
    expect(formatSubCategoryLabel(null)).toBe('');
    expect(formatSubCategoryLabel('')).toBe('');
    expect(formatSubCategoryLabel('bedsitter')).toBe('Bedsitter');
    expect(formatSubCategoryLabel('standalone-house')).toBe('Standalone House');
    expect(formatSubCategoryLabel('off-plan-project')).toBe('Off-plan Project');
  });

  /**
   * Property: every navigation href resolves to an existing route module in
   * the App Router tree, so no rendered nav link can lead to a 404.
   */
  it('resolves every nav href to an existing app route', () => {
    const appDir = path.resolve(__dirname, '../app');
    const links = collectNavLinks();
    expect(links.length).toBeGreaterThan(50);
    for (const link of links) {
      const pathname = hrefPathname(link.href);
      expect(pathname.startsWith('/')).toBe(true);
      const routeFile =
        pathname === '/'
          ? path.join(appDir, 'page.tsx')
          : path.join(appDir, pathname, 'page.tsx');
      expect(
        fs.existsSync(routeFile),
        `expected route file ${routeFile} for href ${link.href}`,
      ).toBe(true);
    }
  });

  it('gates account destinations through existing routes', () => {
    expect(NAV_ACTION_HREFS.savedProperties).toBe('/account/saved');
    expect(NAV_ACTION_HREFS.account).toBe('/account');
    expect(NAV_ACTION_HREFS.postProperty).toBe('/post-property');
  });
});
