'use client';

/**
 * FooterInstallLink — discreet install link for the site-wide footer.
 *
 * - If beforeinstallprompt is available (Chromium Android/desktop), clicking
 *   it triggers the native install prompt directly.
 * - Otherwise it navigates to /install for manual instructions (iOS, etc.).
 * - Never auto-opens a popup.
 * - Hidden when the app is already running in standalone (installed) mode.
 * - Respects the user's permanent dismissal: not shown automatically as a
 *   banner, but this link stays available so users can install later.
 */

import React from 'react';
import { useRouter } from 'next/navigation';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export function FooterInstallLink() {
  const router = useRouter();
  const { isInstalled, canPrompt, triggerPrompt } = usePWAInstall();

  // Don't show the link when the app is already installed.
  if (isInstalled) return null;

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (canPrompt) {
      await triggerPrompt();
    } else {
      router.push('/install');
    }
  };

  return (
    <li>
      <a
        href="/install"
        onClick={handleClick}
        className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors inline-flex items-center gap-1.5 font-medium"
        aria-label="Install the KejaLens app"
      >
        {/* Smartphone icon */}
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
        Install KejaLens App
      </a>
    </li>
  );
}
