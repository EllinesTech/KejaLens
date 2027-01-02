'use client';

/**
 * InstallPrompt — root-layout mount point for the PWA install experience.
 *
 * Renders <FirstVisitInvitation />, the one-time bottom invitation card.
 * The invitation itself decides visibility (installed state, dismissal,
 * and current route — it never shows on /install). Mounting here keeps the
 * beforeinstallprompt / appinstalled capture active on every route because
 * the invitation's usePWAInstall hook registers those listeners early.
 *
 * No popup or native prompt is ever triggered without an explicit click;
 * the footer link, header pill, mobile drawer link and /install page remain
 * available regardless of the invitation's state.
 */

import { FirstVisitInvitation } from './FirstVisitInvitation';

export default function InstallPrompt() {
  return <FirstVisitInvitation />;
}
