import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Home } from 'lucide-react';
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
 *   Right  — List Property + HeaderActions (shrink-0, ml-4)
 *
 * Auth-conditional rendering lives inside the client component HeaderActions:
 *   Logged-out : Login + Sign Up
 *   Logged-in  : My Account dropdown + notification bell (far right)
 * The bell is NOT rendered here — it is auth-gated inside HeaderActions.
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
            className="h-12 md:h-[78px] w-auto object-contain"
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

          {/* List Property — always visible, emerald outlined pill */}
          <Link
            href={NAV_ACTION_HREFS.postProperty}
            className="inline-flex items-center gap-1.5 border border-emerald-600 text-emerald-700 text-xs font-medium px-2.5 py-1 rounded-full hover:bg-emerald-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            <Home size={12} aria-hidden="true" />
            List Property
          </Link>

          {/* Auth-conditional: Login+SignUp (logged-out) or MyAccount+Bell (logged-in) */}
          <HeaderActions />
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
