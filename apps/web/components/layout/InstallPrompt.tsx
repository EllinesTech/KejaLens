'use client';

/**
 * InstallPrompt — "Install KejaLens" experience.
 *
 * Desktop / Android Chrome: captures beforeinstallprompt and shows a small
 * bottom-right banner with an Install button. Dismissed on close or after
 * successful install; never shown again in this browser session or after
 * the user has dismissed it 2× across sessions (localStorage counter).
 *
 * iPhone / iPad (Safari): Safari does not fire beforeinstallprompt.
 * Show a small informational drawer explaining how to Add to Home Screen.
 * Hidden automatically if already running in standalone mode.
 *
 * Not shown:
 * - If the app is already installed (display-mode: standalone)
 * - On subsequent visits after 2 permanent dismissals
 * - During server-side rendering
 */

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { X, Share, Plus } from 'lucide-react';

const DISMISSED_KEY = 'keja_install_dismissed';
const MAX_DISMISSALS = 2;

type Platform = 'chromium' | 'ios-safari' | 'none';
type Visibility = 'hidden' | 'visible' | 'closing';

function getPlatform(): Platform {
  if (typeof window === 'undefined') return 'none';

  // Already installed — don't show
  if (window.matchMedia('(display-mode: standalone)').matches) return 'none';
  // iOS Safari detection
  const ua = navigator.userAgent;
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isSafari = /safari/i.test(ua) && !/chrome|chromium|crios/i.test(ua);
  if (isIOS && isSafari) return 'ios-safari';
  // Chrome/Chromium on Android or desktop: handled via beforeinstallprompt
  return 'chromium';
}

function getDismissalCount(): number {
  try {
    return parseInt(localStorage.getItem(DISMISSED_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function incrementDismissalCount() {
  try {
    localStorage.setItem(DISMISSED_KEY, String(getDismissalCount() + 1));
  } catch {
    // ignore
  }
}

export default function InstallPrompt() {
  const [visibility, setVisibility] = useState<Visibility>('hidden');
  const [platform, setPlatform] = useState<Platform>('none');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const deferredPromptRef = useRef<any>(null);

  useEffect(() => {
    const plat = getPlatform();
    setPlatform(plat);

    if (plat === 'none') return;
    if (getDismissalCount() >= MAX_DISMISSALS) return;

    if (plat === 'ios-safari') {
      // Show after a 3 s delay so the page settles first
      const t = setTimeout(() => setVisibility('visible'), 3000);
      return () => clearTimeout(t);
    }

    // chromium: wait for beforeinstallprompt
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const onPrompt = (e: any) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      const t = setTimeout(() => setVisibility('visible'), 3000);
      return () => clearTimeout(t);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);

    // If installed via the banner, hide
    window.addEventListener('appinstalled', () => {
      deferredPromptRef.current = null;
      close();
    }, { once: true });

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
    };
  }, []);

  const close = (permanent = false) => {
    setVisibility('closing');
    if (permanent) incrementDismissalCount();
    setTimeout(() => setVisibility('hidden'), 350);
  };

  const handleInstall = async () => {
    if (!deferredPromptRef.current) return;
    deferredPromptRef.current.prompt();
    const { outcome } = await deferredPromptRef.current.userChoice;
    if (outcome === 'accepted') {
      deferredPromptRef.current = null;
      close();
    }
  };

  if (visibility === 'hidden') return null;

  const isVisible = visibility === 'visible';

  const commonWrapperStyle: React.CSSProperties = {
    position: 'fixed',
    zIndex: 9990,
    transition: 'opacity 0.35s ease, transform 0.35s ease',
    opacity: isVisible ? 1 : 0,
    pointerEvents: isVisible ? 'auto' : 'none',
  };

  // ── iOS Safari — bottom drawer ─────────────────────────────────────────────
  if (platform === 'ios-safari') {
    return (
      <div
        role="dialog"
        aria-label="Install KejaLens"
        aria-modal="false"
        style={{
          ...commonWrapperStyle,
          bottom: '24px',
          left: '50%',
          transform: `translateX(-50%) translateY(${isVisible ? '0' : '20px'})`,
          width: 'min(380px, calc(100vw - 32px))',
        }}
      >
        <div style={{
          background: 'white',
          borderRadius: '18px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.18)',
          border: '1px solid rgba(8,118,83,0.12)',
          padding: '16px 16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '44px', height: '44px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0 }}>
              <Image src="/icon-512.png" alt="KejaLens" width={44} height={44} style={{ display: 'block' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '14px', color: '#1a1a1a' }}>Install KejaLens</p>
              <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>Add to your Home Screen</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => close(true)}
              style={{
                width: '28px', height: '28px', borderRadius: '50%',
                background: '#f3f4f6', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <X size={14} color="#6b7280" />
            </button>
          </div>

          {/* Instructions */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <p style={{ margin: 0, fontSize: '13px', color: '#4b5563', lineHeight: 1.5 }}>
              Get the full KejaLens experience on your iPhone. No App Store needed.
            </p>
            <ol style={{ margin: 0, paddingLeft: '18px', fontSize: '13px', color: '#374151', lineHeight: 1.6 }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: '6px', listStyle: 'none', paddingLeft: 0, marginLeft: '-18px', marginBottom: '4px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px', borderRadius: '6px', background: '#087653', flexShrink: 0 }}>
                  <Share size={11} color="white" />
                </span>
                Tap the <strong>Share</strong> button in Safari
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '6px', listStyle: 'none', paddingLeft: 0, marginLeft: '-18px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '22px', height: '22px', borderRadius: '6px', background: '#087653', flexShrink: 0 }}>
                  <Plus size={11} color="white" />
                </span>
                Tap <strong>Add to Home Screen</strong>
              </li>
            </ol>
          </div>

          {/* Gold accent bottom line */}
          <div style={{ height: '2px', borderRadius: '1px', background: 'linear-gradient(90deg, #c5a04a, #e8c97a)', margin: '0 -4px' }} />
        </div>
      </div>
    );
  }

  // ── Chromium (desktop + Android) — bottom-right banner ────────────────────
  return (
    <div
      role="dialog"
      aria-label="Install KejaLens"
      aria-modal="false"
      style={{
        ...commonWrapperStyle,
        bottom: '24px',
        right: '24px',
        transform: `translateY(${isVisible ? '0' : '20px'})`,
        width: 'min(320px, calc(100vw - 32px))',
      }}
    >
      <div style={{
        background: 'white',
        borderRadius: '18px',
        boxShadow: '0 8px 40px rgba(0,0,0,0.16)',
        border: '1px solid rgba(8,118,83,0.12)',
        overflow: 'hidden',
      }}>
        {/* Emerald top accent */}
        <div style={{ height: '3px', background: 'linear-gradient(90deg, #087653, #065f42)' }} />

        <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0 }}>
              <Image src="/icon-512.png" alt="KejaLens" width={40} height={40} style={{ display: 'block' }} />
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: '13px', color: '#1a1a1a' }}>Install KejaLens</p>
              <p style={{ margin: 0, fontSize: '11px', color: '#6b7280' }}>Kenya property, made clearer</p>
            </div>
            <button
              type="button"
              aria-label="Close"
              onClick={() => close(true)}
              style={{
                width: '26px', height: '26px', borderRadius: '50%',
                background: '#f3f4f6', border: 'none', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <X size={12} color="#6b7280" />
            </button>
          </div>

          {/* Install button */}
          <button
            type="button"
            onClick={handleInstall}
            style={{
              width: '100%',
              padding: '9px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #087653 0%, #065f42 100%)',
              color: 'white',
              fontWeight: 600,
              fontSize: '13px',
              border: 'none',
              cursor: 'pointer',
              letterSpacing: '0.02em',
            }}
          >
            Install App
          </button>
        </div>
      </div>
    </div>
  );
}
