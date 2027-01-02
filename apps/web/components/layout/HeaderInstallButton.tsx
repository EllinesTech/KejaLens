'use client';

/**
 * HeaderInstallButton — discreet "Install App" option for the desktop header.
 *
 * - Hidden when the app is already installed.
 * - Links to /install for all devices (universal, no direct prompt here).
 * - Visually discreet: icon + short label, matches existing header pill style.
 */

import React from 'react';
import Link from 'next/link';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export function HeaderInstallButton() {
  const { isInstalled } = usePWAInstall();

  if (isInstalled) return null;

  return (
    <Link
      href="/install"
      aria-label="Install the KejaLens app"
      data-testid="header-install-button"
      className="inline-flex items-center gap-1.5 border border-primary/50 text-primary/80 text-xs font-medium px-2.5 py-1 rounded-full hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      {/* Download/install icon */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        width="12"
        height="12"
        aria-hidden="true"
      >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
      Install App
    </Link>
  );
}
