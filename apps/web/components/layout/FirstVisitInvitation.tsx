'use client';

/**
 * FirstVisitInvitation — compact one-time PWA install invitation.
 *
 * Shows once on the first eligible visit as a bottom card. Conditions:
 *  1. The user has NOT permanently dismissed it (localStorage key
 *     pwa-install-dismissed). Suppression never resets that preference.
 *  2. The app is NOT already running in standalone (installed) mode.
 *  3. The current route is NOT /install — the user is already on the
 *     install page, so the invitation would only cover the very CTA and
 *     instructions it points at. Route changes re-evaluate visibility.
 *
 * A native prompt is only ever triggered from the primary button's click
 * handler; otherwise the button routes to /install.
 *
 * While visible, the component sets `kl-install-invitation-visible` on
 * <body> so global CSS can keep the footer install link reachable and
 * reposition the Ellinea greeting bubble out of the card's space.
 */

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { usePWAInstall } from '../../hooks/usePWAInstall';

/** Body class toggled while the invitation card is on screen. */
export const INVITATION_VISIBLE_BODY_CLASS = 'kl-install-invitation-visible';

export function FirstVisitInvitation() {
  const router = useRouter();
  const pathname = usePathname();
  const { isInstalled, canPrompt, isDismissed, triggerPrompt, dismiss } = usePWAInstall();

  // Only show after mount so we never flash during SSR hydration.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Suppressed on the install route itself: the page already carries the
  // primary CTA and the per-platform instructions.
  const onInstallRoute = pathname === '/install' || pathname?.startsWith('/install/') === true;

  const visible = mounted && !isInstalled && !isDismissed && !onInstallRoute;

  // Announce visibility on <body> so footer clearance and chat-bubble
  // stacking (globals.css) follow the invitation's actual state.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle(INVITATION_VISIBLE_BODY_CLASS, visible);
    return () => {
      document.body.classList.remove(INVITATION_VISIBLE_BODY_CLASS);
    };
  }, [visible]);

  if (!visible) return null;

  const handleInstall = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (canPrompt) {
      await triggerPrompt();
    } else {
      router.push('/install');
    }
  };

  const handleDismiss = (e: React.MouseEvent) => {
    e.preventDefault();
    dismiss();
  };

  return (
    <div
      role="region"
      aria-label="Install KejaLens app"
      data-testid="first-visit-invitation"
      // Bottom offsets clear the cookie-consent strip (tallest at small
      // widths) at every breakpoint; md+ banners are shorter, so the card
      // sits lower there while still clearing the strip.
      className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+9.5rem)] md:bottom-[calc(env(safe-area-inset-bottom)+8.5rem)] z-40 pointer-events-none"
    >
      {/* Inner card — centred, max-width, pointer-events only on the card */}
      <div className="pointer-events-auto mx-auto mb-3 w-full max-w-lg px-4">
        <div className="overflow-hidden rounded-2xl border border-emerald-800/30 shadow-2xl"
          style={{
            background: 'linear-gradient(135deg, #065f42 0%, #087653 60%, #0a8f62 100%)',
          }}
        >
          {/* Gold accent bar */}
          <div
            className="h-[3px] w-full"
            style={{
              background: 'linear-gradient(90deg, transparent, #c5a04a, transparent)',
            }}
          />

          <div className="px-4 py-3 sm:px-5 sm:py-4">
            {/* Header row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {/* App icon placeholder */}
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11"
                  style={{ background: 'rgba(255,255,255,0.12)' }}
                  aria-hidden="true"
                >
                  {/* Home/building icon */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#c5a04a"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    width="20"
                    height="20"
                    aria-hidden="true"
                  >
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm font-bold leading-tight text-white sm:text-base">
                    Install KejaLens
                  </p>
                  <p className="mt-0.5 text-[11px] text-white/60 sm:text-xs">
                    Free · No App Store needed
                  </p>
                </div>
              </div>

              {/* Dismiss button */}
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss installation invitation"
                className="-mr-1 -mt-0.5 shrink-0 rounded p-1 text-white/50 transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  width="18"
                  height="18"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {/* Body text */}
            <p className="mt-2 text-xs leading-relaxed text-white/75 sm:mt-3 sm:text-sm">
              Get quicker access to properties and your favourite property discoveries by
              installing KejaLens on your device.
            </p>

            {/* Action buttons — stacked full-width below 384px so neither
                button is clipped at 320px; side-by-side from 390px up. */}
            <div className="mt-3 flex flex-col gap-2.5 xs:flex-row xs:items-center sm:mt-4">
              <button
                type="button"
                onClick={handleInstall}
                aria-label="Install KejaLens"
                className="flex-1 rounded-xl py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:py-2.5 sm:text-sm"
                style={{
                  background: '#c5a04a',
                  color: '#fff',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = '#d4af57';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = '#c5a04a';
                }}
              >
                Install KejaLens
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Maybe later — dismiss"
                className="flex-1 rounded-xl py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 sm:py-2.5 sm:text-sm"
                style={{
                  background: 'rgba(255,255,255,0.10)',
                  color: 'rgba(255,255,255,0.80)',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.18)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.10)';
                }}
              >
                Maybe later
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
