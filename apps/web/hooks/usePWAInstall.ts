'use client';

/**
 * usePWAInstall — shared hook for PWA installation state.
 *
 * Detects whether the app is already installed via:
 *   - window.matchMedia('(display-mode: standalone)')  (Chromium/Safari desktop)
 *   - navigator.standalone  (iOS Safari legacy property)
 *   - appinstalled event  (fires once Chrome records a successful install)
 *
 * Tracks whether a native install prompt is available (beforeinstallprompt).
 * Tracks whether the user has permanently dismissed the install promotion.
 *
 * NOTE: Detection is best-effort. Not all browsers expose these signals.
 * Running in a browser that does not support any of these methods means
 * isInstalled will always be false even if the app is installed.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

/** localStorage key used to record a permanent dismissal. */
export const INSTALL_DISMISSED_KEY = 'pwa-install-dismissed';

/** localStorage key used by the legacy counter (kept for migration). */
const LEGACY_KEY = 'keja_install_dismissed';

/** Returns true if the user has permanently dismissed the install promotion. */
export function getInstallDismissed(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    // New boolean flag takes precedence.
    if (localStorage.getItem(INSTALL_DISMISSED_KEY) === 'true') return true;
    // Migrate from the old counter: any prior dismissal counts as permanent.
    const legacy = parseInt(localStorage.getItem(LEGACY_KEY) ?? '0', 10);
    return legacy >= 1;
  } catch {
    return false;
  }
}

/** Persists a permanent dismissal in localStorage. */
export function setInstallDismissed(): void {
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, 'true');
    // Remove the old counter so it does not interfere.
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Ignore — private browsing or quota exceeded.
  }
}

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export interface PWAInstallState {
  /** True when the app is running in standalone (installed) mode. */
  isInstalled: boolean;
  /** True when a native beforeinstallprompt event is held and ready. */
  canPrompt: boolean;
  /** True when the user has permanently dismissed install promotions. */
  isDismissed: boolean;
  /**
   * Trigger the native install prompt (Chromium only).
   * Does nothing if canPrompt is false.
   * Returns the user's outcome, or null if no prompt was available.
   */
  triggerPrompt: () => Promise<'accepted' | 'dismissed' | null>;
  /** Permanently dismiss install promotions. */
  dismiss: () => void;
}

/** Returns true if the current context is the installed standalone app. */
function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  // iOS Safari
  if ((navigator as { standalone?: boolean }).standalone === true) return true;
  // Chromium / Safari desktop
  try {
    return window.matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

export function usePWAInstall(): PWAInstallState {
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return detectStandalone();
  });
  const [canPrompt, setCanPrompt] = useState(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return getInstallDismissed();
  });

  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Re-read stored dismissal on mount (handles SSR mismatch).
    setIsDismissed(getInstallDismissed());

    // Re-check standalone on mount.
    setIsInstalled(detectStandalone());

    // Listen for display-mode changes (e.g. user installs via browser UI).
    let mql: MediaQueryList | null = null;
    const onDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) setIsInstalled(true);
    };
    try {
      mql = window.matchMedia('(display-mode: standalone)');
      mql.addEventListener('change', onDisplayModeChange);
    } catch {
      // Browser does not support matchMedia.
    }

    // appinstalled fires when Chrome records a successful install.
    const onAppInstalled = () => {
      setIsInstalled(true);
      deferredPromptRef.current = null;
      setCanPrompt(false);
    };
    window.addEventListener('appinstalled', onAppInstalled);

    // Capture the native install prompt.
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      setCanPrompt(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);

    return () => {
      try {
        mql?.removeEventListener('change', onDisplayModeChange);
      } catch {
        // ignore
      }
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    };
  }, []);

  const triggerPrompt = useCallback(async (): Promise<'accepted' | 'dismissed' | null> => {
    if (!deferredPromptRef.current) return null;
    const prompt = deferredPromptRef.current;
    deferredPromptRef.current = null;
    setCanPrompt(false);
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
    } else {
      // Native prompt dismissed by user — treat as permanent suppression.
      setInstallDismissed();
      setIsDismissed(true);
    }
    return outcome;
  }, []);

  const dismiss = useCallback(() => {
    setInstallDismissed();
    setIsDismissed(true);
  }, []);

  return { isInstalled, canPrompt, isDismissed, triggerPrompt, dismiss };
}
