import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Bell, Home } from 'lucide-react';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';
import { HeaderActions } from './HeaderActions';
import { NAV_ACTION_HREFS } from '../../lib/navigation';

/**
 * Server-component header shell.
 *
 * Three-zone layout (logo | nav | actions):
 *   Left   — logo (shrink-0, mr-6 guarantees ≥1.5rem gap before first nav item)
 *   Centre — MegaMenu (flex-1, min-w-0, centered; shown on lg+ only)
 *   Right  — bell + List Property + HeaderActions (shrink-0, ml-4)
 *
 * Auth-conditional rendering (Login + Sign Up vs. account menu) lives inside
 * the client component HeaderActions so this shell stays a static server component.
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-surface shadow-sm">
      <nav className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8 flex items-center h-16 md:h-[104px]">

        {/* ── Zone 1: Logo ── shrink-0, right margin provides clearance from nav */}
        <a href="/" className="shrink-0 mr-6" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={420}
            height={140}
            priority
            className="h-14 md:h-[90px] w-auto object-contain"
          />
        </a>

        {/* ── Zone 2: Desktop nav (lg+) ── flex-1 + min-w-0 fills space without
            pushing the logo or actions. Centered via justify-center inside. */}
        <div className="hidden lg:flex flex-1 min-w-0 justify-center overflow-hidden">
          <MegaMenu />
        </div>

        {/* Spacer on tablet (md–lg): keeps logo left and actions right when nav
            is hidden. Collapses to zero on mobile so hamburger aligns right. */}
        <div className="hidden md:block lg:hidden flex-1" />

        {/* ── Zone 3: Right actions ── shrink-0, never compressed */}
        <div className="hidden md:flex items-center gap-2 shrink-0 ml-4">

          {/* List Property — gold outlined pill, before the bell */}
          <Link
            href={NAV_ACTION_HREFS.postProperty}
            className="inline-flex items-center gap-1.5 border border-[#c4913a] text-[#c4913a] text-sm font-medium px-3 py-1.5 rounded-full hover:bg-[#c4913a]/10 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-2"
          >
            <Home size={13} aria-hidden="true" />
            List Property
          </Link>

          {/* Notification bell */}
          <Link
            href={NAV_ACTION_HREFS.account}
            aria-label="Notifications"
            className="relative w-9 h-9 flex items-center justify-center rounded-full text-ink-secondary hover:text-primary hover:bg-surface transition-colors"
          >
            <Bell size={20} />
            <span
              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent"
              aria-hidden="true"
            />
          </Link>

          {/* Login + Sign Up OR account menu — client component, reads auth state */}
          <HeaderActions />
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
