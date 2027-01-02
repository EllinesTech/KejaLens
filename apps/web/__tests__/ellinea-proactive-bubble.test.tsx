import { render, screen, act, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { EllineaProactiveBubble } from '../components/communication/EllineaProactiveBubble';
import FloatingComm from '../components/communication/FloatingComm';

// The bubble reads the current route (it suppresses itself on /install).
const navState = vi.hoisted(() => ({ pathname: '/' as string }));
vi.mock('next/navigation', () => ({
  usePathname: () => navState.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const WELCOME_TEXT = /Looking for a place to call home/i;
const SEEN_KEY = 'ellinea_welcome_seen';

describe('EllineaProactiveBubble', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    navState.pathname = '/';
    Element.prototype.scrollIntoView = () => {};
    window.sessionStorage.clear();
    window.localStorage.clear();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({}) })));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is suppressed on the /install route so install instructions stay readable', () => {
    navState.pathname = '/install';
    const { unmount } = render(<EllineaProactiveBubble onOpen={() => {}} />);
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();
    expect(window.sessionStorage.getItem(SEEN_KEY)).toBeNull();
    unmount();
  });

  it('appears once after the 4-second delay and marks the session as seen', () => {
    const { unmount } = render(<EllineaProactiveBubble onOpen={() => {}} />);

    act(() => {
      vi.advanceTimersByTime(3999);
    });
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText(WELCOME_TEXT)).toBeInTheDocument();
    expect(window.sessionStorage.getItem(SEEN_KEY)).toBe('1');

    unmount();
  });

  it('does not reappear after dismissal, even across remounts', () => {
    const first = render(<EllineaProactiveBubble onOpen={() => {}} />);
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    fireEvent.click(screen.getByLabelText('Dismiss welcome message'));
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();
    first.unmount();

    const second = render(<EllineaProactiveBubble onOpen={() => {}} />);
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();
    second.unmount();
  });

  it('never re-shows the invitation once the chat has been opened before the delay', () => {
    const { unmount } = render(<FloatingComm />);

    // Visitor opens the chat before the welcome timer fires.
    fireEvent.click(screen.getByLabelText('Open Ellinea chat assistant'));
    expect(window.sessionStorage.getItem(SEEN_KEY)).toBe('1');
    expect(screen.getAllByText('Ellinea').length).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(6_000);
    });
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();

    // Minimise the chat: the bubble remounts but must not appear again.
    fireEvent.click(screen.getByLabelText('Minimise chat'));
    act(() => {
      vi.advanceTimersByTime(6_000);
    });
    expect(screen.queryByText(WELCOME_TEXT)).not.toBeInTheDocument();

    unmount();
  });
});
