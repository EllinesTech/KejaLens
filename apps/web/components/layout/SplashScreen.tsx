'use client';

/**
 * SplashScreen — KejaLens initial loading experience.
 *
 * Shown once per page session: when the React tree mounts for the first time.
 * It sits in front of the page (z-50, fixed, full-viewport), then fades out
 * smoothly into the homepage once the page is ready (onLoad + minimal delay
 * so the icon is never shown for a flash).
 *
 * Respects prefers-reduced-motion: when reduced motion is active the overlay
 * dismisses instantly (no animation, no delay beyond DOM ready).
 *
 * Never blocks navigation — it only runs on the very first mount.
 * Internal Next.js client-side transitions skip this entirely (sessionStorage).
 */

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

const SESSION_KEY = 'keja_splash_shown';

type Phase = 'visible' | 'fading' | 'gone';

export default function SplashScreen() {
  const [phase, setPhase] = useState<Phase>('visible');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Skip if already shown this browser session (internal navigation)
    if (sessionStorage.getItem(SESSION_KEY)) {
      setPhase('gone');
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Mark as shown immediately so back-navigation doesn't retrigger
    sessionStorage.setItem(SESSION_KEY, '1');

    const dismiss = () => {
      if (reducedMotion) {
        setPhase('gone');
        return;
      }
      setPhase('fading');
      timerRef.current = setTimeout(() => setPhase('gone'), 500);
    };

    // Dismiss after window load + short branding beat (400 ms)
    // — never artificial, never blocks the page.
    const minDelay = reducedMotion ? 0 : 400;

    if (document.readyState === 'complete') {
      timerRef.current = setTimeout(dismiss, minDelay);
    } else {
      window.addEventListener('load', () => {
        timerRef.current = setTimeout(dismiss, minDelay);
      }, { once: true });
    }

    // Safety net: never leave stuck after 4 s total
    const safetyTimer = setTimeout(dismiss, 4000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      clearTimeout(safetyTimer);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      role="status"
      aria-label="KejaLens is loading"
      aria-live="polite"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        // Deep emerald brand background
        background: 'linear-gradient(160deg, #054a34 0%, #087653 55%, #065f42 100%)',
        transition: phase === 'fading' ? 'opacity 0.5s ease' : undefined,
        opacity: phase === 'fading' ? 0 : 1,
        // Prevent layout shift — cover everything including safe-area insets
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* Subtle radial glow behind the icon */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: '340px',
          height: '340px',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(197,160,74,0.18) 0%, rgba(8,118,83,0.05) 60%, transparent 100%)',
          animation: 'keja-pulse 2.4s ease-in-out infinite',
          pointerEvents: 'none',
        }}
      />

      {/* Official Emerald City Search App Icon */}
      <div
        style={{
          position: 'relative',
          width: '108px',
          height: '108px',
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 8px 40px rgba(0,0,0,0.35), 0 0 0 1px rgba(197,160,74,0.25)',
          animation: 'keja-icon-in 0.5s cubic-bezier(0.34,1.56,0.64,1) both',
        }}
      >
        <Image
          src="/icon-512.png"
          alt="KejaLens"
          width={108}
          height={108}
          priority
          style={{ display: 'block', width: '100%', height: '100%' }}
        />
      </div>

      {/* Tagline */}
      <p
        style={{
          marginTop: '24px',
          color: 'rgba(247,246,241,0.80)',
          fontSize: '15px',
          fontWeight: 500,
          letterSpacing: '0.03em',
          fontFamily: 'var(--font-inter, system-ui, sans-serif)',
          animation: 'keja-fade-up 0.5s 0.15s ease both',
        }}
      >
        Finding your place&hellip;
      </p>

      {/* Thin gold progress bar at the bottom */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '2px',
          background: 'rgba(197,160,74,0.25)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: '100%',
            background: 'linear-gradient(90deg, #c5a04a, #e8c97a)',
            animation: 'keja-bar 2s cubic-bezier(0.4,0,0.2,1) forwards',
          }}
        />
      </div>

      {/* Keyframe definitions — scoped style tag */}
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          @keyframes keja-pulse {
            0%, 100% { transform: scale(1); opacity: 0.8; }
            50%       { transform: scale(1.12); opacity: 1; }
          }
          @keyframes keja-icon-in {
            from { transform: scale(0.80); opacity: 0; }
            to   { transform: scale(1);   opacity: 1; }
          }
          @keyframes keja-fade-up {
            from { transform: translateY(6px); opacity: 0; }
            to   { transform: translateY(0);   opacity: 1; }
          }
          @keyframes keja-bar {
            from { width: 0%; }
            to   { width: 100%; }
          }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes keja-pulse  { from, to { opacity: 1; } }
          @keyframes keja-icon-in { from, to { opacity: 1; } }
          @keyframes keja-fade-up { from, to { opacity: 1; } }
          @keyframes keja-bar     { from, to { width: 100%; } }
        }
      `}</style>
    </div>
  );
}
