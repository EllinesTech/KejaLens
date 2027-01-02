/**
 * Tests — PWA install experience
 *
 * Covers:
 * - First-visit invitation shows once for eligible visitors (never as a dialog,
 *   never auto-triggering the native prompt)
 * - Invitation is suppressed on the /install route without touching the
 *   stored dismissal preference, and visibility follows route changes
 * - Dismissal persists across refresh/remount/navigation
 * - Installed-app detection suppresses every promotion
 * - Header, footer and mobile-drawer install entries stay reachable after
 *   dismissal and route to /install
 * - /install page: primary CTA first, Android/iOS instructions present,
 *   native prompt fired only from a click, installed state replaces content
 */

import { cleanup, render, screen, fireEvent, act, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach, type Mock } from 'vitest';
import React from 'react';

// ── Mutable router state shared with the mocked App Router hooks ────────────
const mocks = vi.hoisted(() => ({
  pathname: '/' as string,
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mocks.push,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => mocks.pathname,
  useSearchParams: () => new URLSearchParams(),
}));

// ── Mock next/image (page hero and mobile nav use it) ──────────────────────
vi.mock('next/image', () => ({
  default: ({ alt, ...props }: { alt: string; [k: string]: unknown }) =>
    // eslint-disable-next-line @next/next/no-img-element
    React.createElement('img', { alt, ...props }),
}));

// ── Mock auth context + unread badge for MobileNav rendering ────────────────
const authState = vi.hoisted(() => ({ user: null as null | { email: string } }));
vi.mock('../lib/auth-context', () => ({
  useAuth: () => ({ user: authState.user, isLoading: false, refresh: vi.fn() }),
}));
vi.mock('../lib/use-unread-count', () => ({
  useUnreadCount: () => ({ count: 0 }),
}));

// ── Helpers ────────────────────────────────────────────────────────────────

function clearStorage() {
  localStorage.clear();
  sessionStorage.clear();
  document.body.classList.remove('kl-install-invitation-visible');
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
  })) as unknown as typeof window.matchMedia;
  return () => { window.matchMedia = original; };
}

/** Override navigator.userAgent for platform detection. Returns a restore fn. */
function simulateUserAgent(ua: string) {
  const original = window.navigator.userAgent;
  Object.defineProperty(window.navigator, 'userAgent', {
    value: ua,
    configurable: true,
  });
  return () => {
    Object.defineProperty(window.navigator, 'userAgent', {
      value: original,
      configurable: true,
    });
  };
}

/** Fire a fake beforeinstallprompt event carrying a spy-backed prompt. */
function fireBeforeInstallPrompt(promptSpy: Mock, outcome: 'accepted' | 'dismissed') {
  const evt = new Event('beforeinstallprompt', { cancelable: true });
  Object.assign(evt, {
    prompt: promptSpy,
    userChoice: Promise.resolve({ outcome }),
  });
  act(() => {
    window.dispatchEvent(evt);
  });
}

// ── Imports under test ─────────────────────────────────────────────────────

import InstallPrompt from '../components/layout/InstallPrompt';
import { FirstVisitInvitation } from '../components/layout/FirstVisitInvitation';
import { FooterInstallLink } from '../components/layout/FooterInstallLink';
import { HeaderInstallButton } from '../components/layout/HeaderInstallButton';
import { MobileNav } from '../components/layout/MobileNav';
import { EllineaProactiveBubble } from '../components/communication/EllineaProactiveBubble';
import { Navbar } from '../components/layout/Navbar';
import InstallPageClient from '../app/install/InstallPageClient';
import {
  getInstallDismissed,
  setInstallDismissed,
  INSTALL_DISMISSED_KEY,
} from '../hooks/usePWAInstall';

// ── Tests ───────────────────────────────────────────────────────────────────

beforeEach(() => {
  clearStorage();
  mocks.pathname = '/';
  mocks.push.mockClear();
});

afterEach(() => {
  cleanup();
  clearStorage();
});

describe('First-visit invitation — display conditions', () => {
  it('renders the invitation region for an eligible first-time visitor', () => {
    render(<InstallPrompt />);
    expect(screen.getByTestId('first-visit-invitation')).toBeInTheDocument();
  });

  it('renders an accessible region, not a modal dialog', () => {
    render(<InstallPrompt />);
    expect(screen.getByRole('region', { name: /install kejalens app/i })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('exposes both a primary install action and a dismissal action', () => {
    render(<InstallPrompt />);
    expect(screen.getByRole('button', { name: 'Install KejaLens' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /maybe later/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /dismiss installation invitation/i })).toBeInTheDocument();
  });

  it('marks the body so footer clearance and chat stacking CSS apply while visible', () => {
    render(<InstallPrompt />);
    expect(document.body.classList.contains('kl-install-invitation-visible')).toBe(true);
  });

  it('removes the body marker once dismissed', () => {
    render(<InstallPrompt />);
    fireEvent.click(screen.getByRole('button', { name: /maybe later/i }));
    expect(document.body.classList.contains('kl-install-invitation-visible')).toBe(false);
  });

  it('does not trigger the native install prompt without a click', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPrompt />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    await act(async () => { await Promise.resolve(); });
    expect(promptSpy).not.toHaveBeenCalled();
  });

  it('hides the invitation when running in standalone (installed) mode', () => {
    const restore = simulateStandalone(true);
    try {
      render(<InstallPrompt />);
      expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
    } finally {
      restore();
    }
  });

  it('hides the invitation after a permanent dismissal', () => {
    render(<InstallPrompt />);
    fireEvent.click(screen.getByRole('button', { name: /maybe later/i }));
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
  });
});

describe('Invitation suppression on /install', () => {
  it('does not render the invitation on the /install route', () => {
    mocks.pathname = '/install';
    render(<InstallPrompt />);
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
  });

  it('does not set the dismissal preference merely by visiting /install', () => {
    mocks.pathname = '/install';
    render(<InstallPrompt />);
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBeNull();
    expect(getInstallDismissed()).toBe(false);
  });

  it('does not mark the body as invitation-visible while on /install', () => {
    mocks.pathname = '/install';
    render(<InstallPrompt />);
    expect(document.body.classList.contains('kl-install-invitation-visible')).toBe(false);
  });

  it('shows the invitation again after navigating away from /install', () => {
    mocks.pathname = '/install';
    const { rerender } = render(<InstallPrompt />);
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();

    mocks.pathname = '/';
    rerender(<InstallPrompt />);
    expect(screen.getByTestId('first-visit-invitation')).toBeInTheDocument();
  });

  it('keeps a stored dismissal suppressed even off /install', () => {
    setInstallDismissed();
    render(<InstallPrompt />);
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
  });
});

describe('Invitation primary action', () => {
  it('routes to /install when no native prompt is available', async () => {
    render(<InstallPrompt />);
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Install KejaLens' }));
    });
    expect(mocks.push).toHaveBeenCalledWith('/install');
  });

  it('triggers the native prompt when canPrompt is true', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPrompt />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    const button = await screen.findByRole('button', { name: 'Install KejaLens' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('hides the invitation after the user accepts the native prompt', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPrompt />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    const button = await screen.findByRole('button', { name: 'Install KejaLens' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
  });

  it('records a permanent dismissal when the native prompt is declined', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPrompt />);
    fireBeforeInstallPrompt(promptSpy, 'dismissed');
    const button = await screen.findByRole('button', { name: 'Install KejaLens' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(localStorage.getItem(INSTALL_DISMISSED_KEY)).toBe('true');
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
  });
});

describe('Dismissal persistence', () => {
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

  it('dismissal survives a simulated refresh (fresh mount reads storage)', () => {
    setInstallDismissed();
    const { unmount } = render(<InstallPrompt />);
    unmount();
    render(<InstallPrompt />);
    expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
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

describe('Install access survives dismissal', () => {
  beforeEach(() => {
    setInstallDismissed();
  });

  it('footer link remains available after dismissal', () => {
    render(<FooterInstallLink />);
    expect(screen.getByRole('link', { name: /install the kejalens app/i })).toBeInTheDocument();
  });

  it('header install button remains available after dismissal', () => {
    render(<HeaderInstallButton />);
    expect(screen.getByRole('link', { name: /install the kejalens app/i })).toBeInTheDocument();
  });

  it('mobile drawer install link remains available after dismissal', () => {
    render(<MobileNav />);
    expect(screen.getByTestId('mobile-install-link')).toBeInTheDocument();
  });

  it('header and footer entries both link to /install and clicking routes there', async () => {
    render(
      <>
        <HeaderInstallButton />
        <FooterInstallLink />
      </>,
    );
    const links = screen.getAllByRole('link', { name: /install the kejalens app/i });
    expect(links).toHaveLength(2);
    links.forEach((link) => expect(link).toHaveAttribute('href', '/install'));
    // The footer entry is the interactive one (native prompt or router push).
    await act(async () => {
      fireEvent.click(links[1]);
    });
    expect(mocks.push).toHaveBeenCalledWith('/install');
  });
});

describe('Header install button', () => {
  it('renders a discreet pill linking to /install', () => {
    render(<HeaderInstallButton />);
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    expect(link).toHaveAttribute('href', '/install');
    expect(screen.getByText('Install App')).toBeInTheDocument();
  });

  it('is present inside the rendered Navbar action row', () => {
    render(<Navbar />);
    expect(screen.getAllByText('Install App').length).toBeGreaterThan(0);
  });

  it('hides when the app is already installed', () => {
    const restore = simulateStandalone(true);
    try {
      render(<HeaderInstallButton />);
      expect(screen.queryByRole('link', { name: /install the kejalens app/i })).toBeNull();
    } finally {
      restore();
    }
  });
});

describe('Mobile drawer install link', () => {
  it('renders the link pointing to /install', () => {
    render(<MobileNav />);
    const link = screen.getByTestId('mobile-install-link');
    expect(link).toHaveAttribute('href', '/install');
    expect(link.textContent).toContain('Install App');
  });

  it('hides when the app is already installed', () => {
    const restore = simulateStandalone(true);
    try {
      render(<MobileNav />);
      expect(screen.queryByTestId('mobile-install-link')).toBeNull();
    } finally {
      restore();
    }
  });
});

describe('Footer install link', () => {
  it('renders the Install KejaLens App link with href /install', () => {
    render(<FooterInstallLink />);
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', '/install');
  });

  it('navigates to /install when no native prompt is available', async () => {
    render(<FooterInstallLink />);
    const link = screen.getByRole('link', { name: /install the kejalens app/i });
    await act(async () => {
      fireEvent.click(link);
    });
    expect(mocks.push).toHaveBeenCalledWith('/install');
  });

  it('triggers the native prompt when available', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<FooterInstallLink />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    const link = await screen.findByRole('link', { name: /install the kejalens app/i });
    await act(async () => {
      fireEvent.click(link);
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('hides when running in standalone mode', () => {
    const restore = simulateStandalone(true);
    try {
      render(<FooterInstallLink />);
      expect(screen.queryByRole('link', { name: /install kejalens app/i })).toBeNull();
    } finally {
      restore();
    }
  });
});

describe('/install page — layout and behaviour', () => {
  it('renders the primary install section before the platform instructions', () => {
    render(<InstallPageClient />);
    const primary = screen.getByTestId('primary-install-section');
    const instructions = screen.getByTestId('install-instructions');
    expect(primary).toBeInTheDocument();
    expect(instructions).toBeInTheDocument();
    expect(
      primary.compareDocumentPosition(instructions) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('renders the primary Install KejaLens App button above the fold area', () => {
    render(<InstallPageClient />);
    const button = screen.getByRole('button', { name: /install kejalens app/i });
    expect(button).toBeInTheDocument();
    const androidCard = screen.getByText(/Android \(Chrome/i);
    expect(
      button.compareDocumentPosition(androidCard) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows the unsupported-browser fallback line when no native prompt is available', () => {
    render(<InstallPageClient />);
    expect(screen.getByText(/does not support one-tap install/i)).toBeInTheDocument();
  });

  it('shows both Android and iOS instruction walkthroughs', () => {
    render(<InstallPageClient />);
    expect(screen.getByText(/three-dot menu/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Add to Home Screen/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Installation from other iOS browsers/i)).toBeInTheDocument();
  });

  it('does not fire the native prompt without a click', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPageClient />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    await act(async () => { await Promise.resolve(); });
    expect(screen.getByTestId('install-app-button')).toBeInTheDocument();
    expect(promptSpy).not.toHaveBeenCalled();
  });

  it('clicking the install button triggers the native prompt when canPrompt is true', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    render(<InstallPageClient />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    const button = await screen.findByTestId('install-app-button');
    await act(async () => {
      fireEvent.click(button);
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
  });

  it('renders inline Safari steps instead of a fake install button on iOS', () => {
    const restore = simulateUserAgent(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    );
    try {
      render(<InstallPageClient />);
      expect(screen.queryByTestId('install-app-button')).toBeNull();
      expect(screen.getAllByText(/Add to Home Screen/i).length).toBeGreaterThan(1);
    } finally {
      restore();
    }
  });

  it('replaces all promotions and instructions with the installed state', () => {
    const restore = simulateStandalone(true);
    try {
      render(<InstallPageClient />);
      expect(screen.getByTestId('already-installed-card')).toBeInTheDocument();
      expect(screen.queryByTestId('primary-install-section')).toBeNull();
      expect(screen.queryByTestId('install-instructions')).toBeNull();
    } finally {
      restore();
    }
  });
});

describe('Proactive greeting stacking hooks', () => {
  it('carries the stable class used by the invitation-stacking CSS', () => {
    vi.useFakeTimers();
    try {
      render(<EllineaProactiveBubble onOpen={() => {}} />);
      act(() => { vi.advanceTimersByTime(4000); });
      const bubble = document.querySelector('.ellinea-proactive-bubble');
      expect(bubble).not.toBeNull();
      expect(bubble?.getAttribute('role')).toBe('dialog');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('Hook listener hygiene', () => {
  it('re-registers its listeners on remount and still prompts exactly once per click', async () => {
    const promptSpy = vi.fn().mockResolvedValue(undefined);
    const { unmount } = render(<FirstVisitInvitation />);
    unmount();
    render(<FirstVisitInvitation />);
    fireBeforeInstallPrompt(promptSpy, 'accepted');
    const button = await screen.findByRole('button', { name: 'Install KejaLens' });
    await act(async () => {
      fireEvent.click(button);
    });
    expect(promptSpy).toHaveBeenCalledTimes(1);
  });

  it('still hides the invitation once a standalone display mode is reported', async () => {
    render(<InstallPrompt />);
    expect(screen.getByTestId('first-visit-invitation')).toBeInTheDocument();

    // Simulate the matchMedia 'change' path through the appinstalled event,
    // which the hook also listens for.
    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    await waitFor(() => {
      expect(screen.queryByTestId('first-visit-invitation')).toBeNull();
    });
  });
});
