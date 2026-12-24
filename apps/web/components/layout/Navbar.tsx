import React from 'react';
import Image from 'next/image';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';
import { ButtonLink } from '../ui/Button';
import { NAV_ACTION_HREFS } from '../../lib/navigation';

/**
 * Server-component header shell: sticky brand bar with the logo, the desktop
 * mega-menu mount, the mobile hamburger mount and the action area. All
 * interactive behaviour lives in the MegaMenu and MobileNav client
 * components, so this shell renders identically on server and client.
 *
 * Design: single row on desktop — logo | nav links (Saved + Account included)
 * | compact CTAs. Log In removed; login access is via the Account nav link.
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-surface shadow-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-[72px]">
        {/* Logo — slightly larger than the previous 64 px height */}
        <a href="/" className="shrink-0" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={280}
            height={93}
            priority
            className="h-[60px] w-auto object-contain"
          />
        </a>

        {/* Desktop navigation — includes Saved and Account in nav flow */}
        <MegaMenu />

        {/* Desktop action area — compact CTA pair; Log In removed */}
        <div className="hidden md:flex items-center gap-1.5">
          <ButtonLink
            href={NAV_ACTION_HREFS.postProperty}
            variant="primary"
            size="sm"
            className="text-xs px-3 py-1.5 whitespace-nowrap"
          >
            List Your Property
          </ButtonLink>
          <ButtonLink
            href={NAV_ACTION_HREFS.register}
            variant="secondary"
            size="sm"
            className="text-xs px-3 py-1.5 whitespace-nowrap"
          >
            Sign Up
          </ButtonLink>
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
