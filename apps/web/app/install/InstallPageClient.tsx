'use client';

import React from 'react';
import Image from 'next/image';
import { usePWAInstall } from '../../hooks/usePWAInstall';

/* ─── Platform detection (client-side only) ─────────────────────── */

type DevicePlatform = 'ios' | 'android' | 'windows' | 'mac' | 'other';

function detectPlatform(): DevicePlatform {
  if (typeof window === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/android/i.test(ua)) return 'android';
  if (/windows/i.test(ua)) return 'windows';
  if (/mac os x/i.test(ua) && !/iphone|ipad|ipod/i.test(ua)) return 'mac';
  return 'other';
}

/* ─── Shared styles ─────────────────────────────────────────────── */

const emerald = '#087653';
const copper = '#c5a04a';

/* ─── Section components ─────────────────────────────────────────── */

function StepBadge({ n }: { n: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 28,
        height: 28,
        borderRadius: '50%',
        background: emerald,
        color: 'white',
        fontWeight: 700,
        fontSize: 13,
        flexShrink: 0,
      }}
    >
      {n}
    </span>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li style={{ display: 'flex', gap: 12, alignItems: 'flex-start', marginBottom: 10 }}>
      <StepBadge n={n} />
      <span style={{ fontSize: 15, color: '#374151', lineHeight: 1.5, paddingTop: 4 }}>{children}</span>
    </li>
  );
}

function PlatformCard({
  title,
  icon,
  children,
  highlighted,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  highlighted?: boolean;
}) {
  return (
    <div
      style={{
        background: 'white',
        borderRadius: 16,
        border: highlighted ? `2px solid ${emerald}` : '1.5px solid #e5e7eb',
        padding: '24px 24px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: highlighted ? emerald : '#f3f4f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
        <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111827' }}>{title}</h2>
      </div>
      <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>{children}</ol>
    </div>
  );
}

/* ─── Already-installed state ────────────────────────────────────── */

function AlreadyInstalled() {
  return (
    <div
      data-testid="already-installed-card"
      style={{
        background: '#f0fdf4',
        border: `1.5px solid ${emerald}`,
        borderRadius: 16,
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        textAlign: 'center',
      }}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke={emerald}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#065f42' }}>
        KejaLens is already installed
      </p>
      <p style={{ margin: 0, fontSize: 14, color: '#4b5563' }}>
        You are viewing this page inside the installed app. Look for the KejaLens icon on your
        home screen or app drawer.
      </p>
    </div>
  );
}

/* ─── Primary install action (first content after the hero) ─────── */

/**
 * PrimaryInstallAction — the page's single primary CTA, placed above every
 * instruction card so it is reachable above the fold on all viewports.
 *
 *  - iOS: no fake native button (Apple does not support beforeinstallprompt);
 *    inline Safari steps are rendered instead.
 *  - Chromium (canPrompt): button triggers the native install prompt on click.
 *  - Unsupported browsers: the button renders with an explanatory line that
 *    points to the device-specific instructions below.
 */
function PrimaryInstallAction({
  canPrompt,
  platform,
  onInstall,
}: {
  canPrompt: boolean;
  platform: DevicePlatform;
  onInstall: () => void;
}) {
  if (platform === 'ios') {
    return (
      <section
        data-testid="primary-install-section"
        aria-label="Install KejaLens on iPhone or iPad"
        style={{
          background: 'white',
          borderRadius: 16,
          border: `2px solid ${emerald}`,
          padding: '24px 24px 12px',
        }}
      >
        <h2 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 700, color: '#111827' }}>
          Add KejaLens to your Home Screen
        </h2>
        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#6b7280' }}>
          Apple browsers install web apps through Safari&apos;s share sheet.
        </p>
        <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          <Step n={1}>
            Open <strong>kejalens.ellines.co.ke</strong> in <strong>Safari</strong>.
          </Step>
          <Step n={2}>Tap the <strong>Share</strong> button at the bottom of the screen.</Step>
          <Step n={3}>Scroll down the share sheet and tap <strong>Add to Home Screen</strong>.</Step>
          <Step n={4}>Tap <strong>Add</strong> in the top-right corner.</Step>
        </ol>
      </section>
    );
  }

  const handleInstallClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (canPrompt) {
      onInstall();
      return;
    }
    // Unsupported browser — guide the user to the manual instructions below.
    document.getElementById('install-instructions')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      data-testid="primary-install-section"
      aria-label="Install KejaLens"
      style={{
        background: 'white',
        borderRadius: 16,
        border: `2px solid ${emerald}`,
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <button
        type="button"
        onClick={handleInstallClick}
        data-testid="install-app-button"
        aria-label="Install KejaLens App"
        style={{
          padding: '13px 24px',
          borderRadius: 10,
          background: `linear-gradient(135deg, ${emerald} 0%, #065f42 100%)`,
          color: 'white',
          fontWeight: 700,
          fontSize: 16,
          border: 'none',
          cursor: 'pointer',
          letterSpacing: '0.02em',
          width: '100%',
        }}
      >
        Install KejaLens App
      </button>
      {!canPrompt && (
        <p style={{ margin: 0, fontSize: 13, color: '#6b7280', textAlign: 'center' }}>
          Your browser does not support one-tap install yet — follow the step-by-step guide
          for your device below.
        </p>
      )}
      {canPrompt && (
        <p style={{ margin: 0, fontSize: 13, color: '#6b7280', textAlign: 'center' }}>
          Tap the button above and your browser will ask to install KejaLens.
        </p>
      )}
    </section>
  );
}

/* ─── SVG icons ─────────────────────────────────────────────────── */

function AndroidIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill={emerald}
      aria-hidden="true"
    >
      <path d="M6 18c0 .55.45 1 1 1h1v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h2v3.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5V19h1c.55 0 1-.45 1-1V8H6v10zm-2.5-1C2.67 17 2 17.67 2 18.5v-9C2 8.67 2.67 8 3.5 8S5 8.67 5 9.5v9c0 .83-.67 1.5-1.5 1.5zm17 0c-.83 0-1.5-.67-1.5-1.5v-9c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v9c0 .83-.67 1.5-1.5 1.5zM15.53 2.16l1.3-1.3c.2-.2.2-.51 0-.71-.2-.2-.51-.2-.71 0l-1.48 1.48C13.85 1.23 12.95 1 12 1c-.96 0-1.86.23-2.66.63L7.85.15c-.2-.2-.51-.2-.71 0-.2.2-.2.51 0 .71l1.31 1.31C7.08 3.04 6 4.6 6 6.5V7h12v-.5c0-1.9-1.08-3.46-2.47-4.34zM10 5H9V4h1v1zm5 0h-1V4h1v1z" />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="#1a1a1a"
      aria-hidden="true"
    >
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
    </svg>
  );
}

function WindowsIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="#0078d4"
      aria-hidden="true"
    >
      <path d="M0 3.449L9.75 2.1v9.451H0m10.949-9.602L24 0v11.549H10.949M0 12.6h9.75v9.451L0 20.699M10.949 12.6H24V24l-13.051-1.851" />
    </svg>
  );
}

function MacIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#1a1a1a"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

/* ─── Main page ─────────────────────────────────────────────────── */

export default function InstallPageClient() {
  const { isInstalled, canPrompt, triggerPrompt } = usePWAInstall();
  const [platform, setPlatform] = React.useState<DevicePlatform>('other');

  React.useEffect(() => {
    setPlatform(detectPlatform());
  }, []);

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#F7F6F1',
        fontFamily: 'var(--font-inter, system-ui, sans-serif)',
      }}
    >
      {/* Hero */}
      <div
        style={{
          background: `linear-gradient(135deg, ${emerald} 0%, #065f42 100%)`,
          color: 'white',
          padding: '40px 24px 36px',
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <div style={{ width: 72, height: 72, borderRadius: 18, overflow: 'hidden' }}>
            <Image src="/icon-512.png" alt="KejaLens app icon" width={72} height={72} />
          </div>
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em' }}>
          Install KejaLens
        </h1>
        <p style={{ margin: 0, fontSize: 16, opacity: 0.85, maxWidth: 480, marginInline: 'auto' }}>
          Browse Kenya property faster, offline‑ready, no App Store needed.
        </p>
        {/* Copper accent line */}
        <div
          style={{
            height: 3,
            borderRadius: 2,
            background: `linear-gradient(90deg, transparent, ${copper}, transparent)`,
            maxWidth: 200,
            margin: '20px auto 0',
          }}
        />
      </div>

      <div
        style={{
          maxWidth: 640,
          margin: '0 auto',
          padding: '24px 16px 240px',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        {/* Installed state replaces every promotion and instruction */}
        {isInstalled ? (
          <AlreadyInstalled />
        ) : (
          <>
            {/* Primary install action — first content item, above the fold */}
            <PrimaryInstallAction
              canPrompt={canPrompt}
              platform={platform}
              onInstall={() => {
                void triggerPrompt();
              }}
            />

            {/* Per-platform manual instructions */}
            <div
              id="install-instructions"
              data-testid="install-instructions"
              style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
            >
              {/* Android */}
              <PlatformCard
                title="Android (Chrome & supported browsers)"
                highlighted={platform === 'android'}
                icon={<AndroidIcon />}
              >
                {canPrompt && platform === 'android' ? (
                  <>
                    <Step n={1}>Tap the <strong>Install KejaLens App</strong> button at the top of this page.</Step>
                    <Step n={2}>Tap <strong>Install</strong> in the browser dialog.</Step>
                    <Step n={3}>Open KejaLens from your home screen or app drawer.</Step>
                  </>
                ) : (
                  <>
                    <Step n={1}>
                      Open <strong>kejalens.ellines.co.ke</strong> in Chrome (or another supported browser).
                    </Step>
                    <Step n={2}>
                      Tap the <strong>three-dot menu</strong> (⋮) in the top-right corner.
                    </Step>
                    <Step n={3}>
                      Tap <strong>&quot;Add to Home screen&quot;</strong> or <strong>&quot;Install app&quot;</strong>.
                    </Step>
                    <Step n={4}>Tap <strong>Install</strong> in the confirmation dialog.</Step>
                    <Step n={5}>Open KejaLens from your home screen or app drawer.</Step>
                  </>
                )}
              </PlatformCard>

              {/* iOS */}
              <PlatformCard
                title="iPhone & iPad (Safari)"
                highlighted={platform === 'ios'}
                icon={<AppleIcon />}
              >
                <Step n={1}>
                  Open <strong>kejalens.ellines.co.ke</strong> in <strong>Safari</strong>.
                  <br />
                  <span style={{ fontSize: 13, color: '#6b7280' }}>
                    Installation from other iOS browsers (Chrome, Firefox) is not supported by Apple.
                  </span>
                </Step>
                <Step n={2}>
                  Tap the{' '}
                  <span
                    aria-label="Share button"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 3,
                      verticalAlign: 'middle',
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke={emerald}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                    <strong>Share</strong>
                  </span>{' '}
                  button at the bottom of the screen.
                </Step>
                <Step n={3}>
                  Scroll down the share sheet and tap{' '}
                  <strong>Add to Home Screen</strong>.
                </Step>
                <Step n={4}>
                  Tap <strong>Add</strong> in the top-right corner.
                </Step>
                <Step n={5}>Open KejaLens from your home screen.</Step>
              </PlatformCard>

              {/* Windows */}
              <PlatformCard
                title="Windows desktop (Chrome / Edge)"
                highlighted={platform === 'windows'}
                icon={<WindowsIcon />}
              >
                {canPrompt && platform === 'windows' ? (
                  <>
                    <Step n={1}>Click the <strong>Install KejaLens App</strong> button at the top of this page.</Step>
                    <Step n={2}>Click <strong>Install</strong> in the browser dialog.</Step>
                    <Step n={3}>KejaLens opens as a standalone window and appears in your taskbar.</Step>
                  </>
                ) : (
                  <>
                    <Step n={1}>
                      Open <strong>kejalens.ellines.co.ke</strong> in Chrome or Edge.
                    </Step>
                    <Step n={2}>
                      Look for the <strong>install icon</strong> (⊕ or computer icon) in the address bar,
                      or open the browser menu (⋮ / …).
                    </Step>
                    <Step n={3}>
                      Click <strong>&quot;Install KejaLens&quot;</strong> or{' '}
                      <strong>&quot;Add to desktop&quot;</strong>.
                    </Step>
                    <Step n={4}>Click <strong>Install</strong> in the confirmation dialog.</Step>
                    <Step n={5}>KejaLens opens as a standalone window and appears in your taskbar.</Step>
                  </>
                )}
              </PlatformCard>

              {/* macOS */}
              <PlatformCard
                title="macOS desktop (Chrome / Safari / Edge)"
                highlighted={platform === 'mac'}
                icon={<MacIcon />}
              >
                {canPrompt && platform === 'mac' ? (
                  <>
                    <Step n={1}>Click the <strong>Install KejaLens App</strong> button at the top of this page.</Step>
                    <Step n={2}>Click <strong>Install</strong> in the browser dialog.</Step>
                    <Step n={3}>KejaLens opens as a standalone window in your Dock.</Step>
                  </>
                ) : (
                  <>
                    <Step n={1}>
                      Open <strong>kejalens.ellines.co.ke</strong> in Chrome, Safari, or Edge.
                    </Step>
                    <Step n={2}>
                      <strong>Chrome/Edge:</strong> look for the install icon (⊕) in the address bar
                      or open the browser menu.
                      <br />
                      <strong>Safari:</strong> go to <em>File → Add to Dock…</em> (macOS Sonoma+).
                    </Step>
                    <Step n={3}>
                      Click <strong>&quot;Install KejaLens&quot;</strong> or{' '}
                      <strong>&quot;Add&quot;</strong>.
                    </Step>
                    <Step n={4}>KejaLens opens as a standalone window in your Dock.</Step>
                  </>
                )}
              </PlatformCard>
            </div>
          </>
        )}

        {/* Footer note */}
        <p
          style={{
            margin: '8px 0 0',
            fontSize: 12,
            color: '#9ca3af',
            textAlign: 'center',
            lineHeight: 1.6,
          }}
        >
          KejaLens is a Progressive Web App. No app store needed.
          Installation is optional — the website works in any browser.
        </p>
      </div>
    </main>
  );
}
