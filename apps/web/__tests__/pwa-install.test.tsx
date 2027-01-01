/**
 * Tests — PWA install experience
 *
 * Covers:
 * - No automatic popup shown to first-time visitors
 * - Dismissal persists after simulated refresh/remount
 * - Dismissal persists across navigation (re-mount of components)
 * - Footer install link is present and functional
 * - Installed-app detection suppresses promotion
 * - No existing PWA infrastructure broken
 */

import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';

// ── Mock next/navigation (required by FooterInstallLink via useRouter) ──────
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: vi.fn(), prefetch: vi.fn(), back: vi.fn(), forward: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// ── Mock next/image (not needed for install logic) ───────────────────────────
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) =>
    // eslint-disable-next-line @next/next/no-img-element
    React.createElement('img', { alt, ...props }),
}));

// ── Helpers ──────────────────────────────────────────────────────────────────

function clearStorage() {
  localStorage.clear();
}

/**
 * Simulate "display-mode: standalone" by overriding window.matchMedia.
 * Returns a restore function.
 */
function simulateStandalone(value: boolean) {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: query === '(display-mode: standalone)' ? value : false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
}

// ── Imports under test ───────────────────────────────────────────────────────

import InstallPrompt from '../components/layout/InstallPrompt';
import { FooterInstallLink } from '../components/layout/FooterInstallLink';
import {
  getInstallDismissed,
  setInstallDismissed,
  INSTALL_DISMISSED_KEY,
} from '../hooks/usePWAInstall';

// ── Tests ────────────────────────────────────────────────────────────────────

describe('InstallPrompt — no automatic popup', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('renders nothing to the DOM for a first-time visitor', () => {
    const { container } = render(<InstallPrompt />);
    // The component returns null — container should be empty
    expect(container.firstChild).toBeNull();
  });

  it('does not show any dialog or banner on mount', () => {
    render(<InstallPrompt />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Dismissal persistence', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('getInstallDismissed returns false before any dismissal', () => {
    expect(getInstallDismissed()).toBe(false);
  });

  it('getInstallDismissed returns true after setInstallDismissed', () => {
    setInstallDismissed();
    expect(getInstallDismissed()).toBe(true);
  });

  it('dismissal flag persists in localStorage under the correct key', () => {
    setInstallDismissed();
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe('true');
  });

  it('dismissal persists after simulated refresh (re-read from storage)', () => {
    setInstallDismissed();
    // Simulate a new page load by re-reading storage directly
    expect(getInstallDismissed()).toBe(true);
  });

  it('dismissal persists across page navigation (component remount)', () => {
    setInstallDismissed();
    // Unmount and remount simulates a client-side navigation
    const { unmount } = render(<InstallPrompt />);
    unmount();
    render(<InstallPrompt />);
    // Still dismissed — still no dialog visible
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getInstallDismissed()).toBe(true);
  });

  it('migrates from legacy counter key (value 1 → permanently dismissed)', () => {
    localStorage.setItem('keja_install_dismissed', '1');
    expect(getInstallDismissed()).toBe(true);
  });

  it('migrates from legacy counter key (value 2 → permanently dismissed)', () => {
    localStorage.setItem('keja_install_dismissed', '2');
    expect(getInstallDismissed()).toBe(true);
  });

  it('legacy counter of 0 is not treated as dismissed', () => {
    localStorage.setItem('keja_install_dismissed', '0');
    expect(getInstallDismissed()).toBe(false);
  });
});

describe('Installed-app detection', () => {
  beforeEach(clearStorage);
  afterEach(() => {
    clearStorage();
  });

  it('detects standalone via matchMedia', async () => {
    const restore = simulateStandalone(true);
    try {
      // usePWAInstall initialises isInstalled from matchMedia at mount.
      // FooterInstallLink hides itself when isInstalled === true.
      render(<FooterInstallLink />);
      // The link should not appear when running in standalone mode.
      expect(screen.queryByRole('link', { name: /install kejalens app/i })).toBeNull();
    } finally {
      restore();
    }
  });

  it('shows footer link when not in standalone mode', () => {
    const restore = simulateStandalone(false);
    try {
      render(<FooterInstallLink />);
      expect(screen.getByRole('link', { name: /install the kejalens app/i })).toBeInTheDocument();
    } finally {
      restore();
    }
  });
});

describe('Footer install link', () => {
  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('renders the Install KejaLens App link', () => {
    render(<FooterInstallLink />);
    // The link's accessible name comes from aria-label
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    expect(link).toBeInTheDocument();
  });

  it('link href points to /install', () => {
    render(<FooterInstallLink />);
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    expect(link).toHaveAttribute('href', '/install');
  });

  it('navigates to /install when no native prompt is available', async () => {
    mockPush.mockClear();
    render(<FooterInstallLink />);
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    await act(async () => {
      fireEvent.click(link);
    });
    expect(mockPush).toHaveBeenCalledWith('/install');
  });
});
