import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Bell, Home, UserCircle } from 'lucide-react';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';
import { NAV_ACTION_HREFS } from '../../lib/navigation';

/**
 * Server-component header shell: sticky brand bar with the logo, the desktop
 * mega-menu mount, the mobile hamburger mount and the action area.
 *
 * Design: logo | nav links | bell → Login → List Your Property → Register
 *
 * Three balanced zones:
 *   Left   — logo (shrink-0)
 *   Centre — MegaMenu (flex-1, justify-center)
 *   Right  — action buttons (shrink-0)
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-surface shadow-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center gap-4 lg:gap-6 h-16 md:h-[104px]">
        {/* Left — logo */}
        <a href="/" className="shrink-0" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={420}
            height={140}
            priority
            className="h-14 md:h-[90px] w-auto object-contain"
          />
        </a>

        {/* Centre — desktop navigation (hidden on mobile) */}
        <div className="hidden md:flex flex-1 justify-center min-w-0">
          <MegaMenu />
        </div>

        {/* Right — icon actions + CTAs (hidden on mobile) */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          {/* Bell / notifications */}
          <Link
            href={NAV_ACTION_HREFS.account}
            aria-label="Notifications"
            className="relative w-9 h-9 flex items-center justify-center rounded-full text-ink-secondary hover:text-primary hover:bg-surface transition-colors"
          >
            <Bell size={20} />
            {/* notification dot */}
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          </Link>

          {/* Login */}
          <Link
            href={NAV_ACTION_HREFS.login}
            className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-primary text-xs font-medium px-3 py-1.5 rounded-full hover:bg-surface transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <UserCircle size={16} aria-hidden="true" />
            Login
          </Link>

          {/* Post Property — compact outlined emerald */}
          <Link
            href={NAV_ACTION_HREFS.postProperty}
            className="inline-flex items-center gap-1.5 border border-primary text-primary text-xs font-medium px-3.5 py-1.5 rounded-full hover:bg-primary/5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <Home size={12} aria-hidden="true" />
            List Your Property
          </Link>

          {/* Register — compact solid emerald */}
          <Link
            href={NAV_ACTION_HREFS.register}
            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-medium px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Register
          </Link>
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
