'use client';

/**
 * InstallPrompt — passive PWA install component.
 *
 * This component no longer auto-opens a popup. It only renders content
 * when the user explicitly interacts via:
 *   - The footer "Install KejaLens App" link
 *   - The /install page
 *
 * It keeps the beforeinstallprompt event captured so that footer and
 * install-page buttons can trigger the native prompt on demand.
 *
 * The component itself renders nothing visible — it is kept in the root
 * layout solely to register the appinstalled and beforeinstallprompt
 * listeners before the user reaches the footer or /install page.
 */

import { useEffect } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export default function InstallPrompt() {
  // Mount the hook at root layout level so event capture happens early.
  // The hook's state is not used here; it is consumed by Footer and /install.
  usePWAInstall();

  // No visible output — all UI lives in Footer and /install page.
  return null;
}
