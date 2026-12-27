/**
 * R2 public image URL resolution — saved-properties rendering tests.
 *
 * The API resolves each saved listing's cover to a full public URL
 * (`listing.coverUrl`). These tests pin the frontend contract: the cover is
 * rendered as an image, and a missing coverUrl falls back to the shared
 * placeholder instead of a broken URL.
 */

import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Module mocks (must precede importing the page under test)
// ---------------------------------------------------------------------------

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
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

vi.mock('../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1' }),
}));

vi.mock('../lib/auth-context', () => ({
  useAuth: vi.fn(() => ({
    user: { id: 'u1', email: 'test@test.com', roles: ['USER'] },
    isLoading: false,
  })),
}));

vi.mock('../components/layout/Navbar', () => ({ Navbar: () => null }));
vi.mock('../components/layout/Footer', () => ({ Footer: () => null }));

// ---------------------------------------------------------------------------
// Import under test (after mocks are set up)
// ---------------------------------------------------------------------------
import SavedPropertiesPage from '../app/account/saved/page';

const FALLBACK = '/images/properties/modern-house.jpg';

function savedItem(coverUrl?: string) {
  return {
    listingId: 'listing-1',
    listing: {
      id: 'listing-1',
      title: 'Bright 2-bedroom apartment in Kileleshwa',
      slug: 'kileleshwa-2-bedroom-rental',
      county: 'Nairobi',
      priceAmount: '65000.00',
      currency: 'KES',
      ...(coverUrl !== undefined ? { coverUrl } : {}),
    },
  };
}

function mockSavedResponse(payload: unknown) {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: true,
      json: () => Promise.resolve(payload),
    } as Response),
  ) as unknown as typeof fetch;
}

beforeEach(() => {
  mockSavedResponse([]);
});

describe('Saved properties page — cover rendering', () => {
  it('renders the API-resolved coverUrl as the card image', async () => {
    const coverUrl = 'https://media.kejalens.co.ke/listings/abc/cover.jpg';
    mockSavedResponse([savedItem(coverUrl)]);

    render(<SavedPropertiesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Bright 2-bedroom apartment/i)).toBeInTheDocument();
    });
    const img = screen.getByRole('img', {
      name: /Bright 2-bedroom apartment in Kileleshwa/i,
    }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(coverUrl);
  });

  it('falls back to the shared placeholder when coverUrl is missing', async () => {
    mockSavedResponse([savedItem()]);

    render(<SavedPropertiesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Bright 2-bedroom apartment/i)).toBeInTheDocument();
    });
    const img = screen.getByRole('img', {
      name: /Bright 2-bedroom apartment in Kileleshwa/i,
    }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(FALLBACK);
  });

  it('reads items from an items-wrapped response shape as well as a bare array', async () => {
    mockSavedResponse({ items: [savedItem('https://media.kejalens.co.ke/listings/abc/2.jpg')] });

    render(<SavedPropertiesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Bright 2-bedroom apartment/i)).toBeInTheDocument();
    });
    const img = screen.getByRole('img', {
      name: /Bright 2-bedroom apartment in Kileleshwa/i,
    }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('https://media.kejalens.co.ke/listings/abc/2.jpg');
  });

  it('does not render an image with an empty or broken src', async () => {
    mockSavedResponse([savedItem('')]);

    render(<SavedPropertiesPage />);

    await waitFor(() => {
      expect(screen.getByText(/Bright 2-bedroom apartment/i)).toBeInTheDocument();
    });
    const img = screen.getByRole('img', {
      name: /Bright 2-bedroom apartment in Kileleshwa/i,
    }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBe(FALLBACK);
  });
});
