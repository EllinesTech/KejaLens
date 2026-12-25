import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Bell, User } from 'lucide-react';
import { MegaMenu } from './MegaMenu';
import { MobileNav } from './MobileNav';
import { NAV_ACTION_HREFS } from '../../lib/navigation';

/**
 * Server-component header shell: sticky brand bar with the logo, the desktop
 * mega-menu mount, the mobile hamburger mount and the action area.
 *
 * Design: logo | nav links | icon actions (bell) | Sign In + Register CTAs.
 */
export function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-surface shadow-sm">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 md:h-[104px]">
        {/* Logo — sized prominently (~1.5x the previous height) on desktop,
            with a compact height below md so the sticky bar stays slim on phones */}
        <a href="/" className="shrink-0 mr-6 md:mr-10" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={420}
            height={140}
            priority
            className="h-14 md:h-[90px] w-auto object-contain"
          />
        </a>

        {/* Vertical divider — separates logo from nav links on desktop */}
        <span className="hidden md:block self-stretch w-px bg-surface mr-6" aria-hidden="true" />

        {/* Desktop navigation — flex-1 so it fills the space between logo and actions */}
        <div className="hidden md:flex flex-1 min-w-0">
          <MegaMenu />
        </div>

        {/* Desktop action area: icon buttons + Post Property + Register */}
        <div className="hidden md:flex items-center gap-3 pl-4">
          {/* Notifications / account */}
          <Link
            href={NAV_ACTION_HREFS.account}
            aria-label="Notifications"
            className="relative w-9 h-9 flex items-center justify-center rounded-full text-ink-secondary hover:text-primary hover:bg-surface transition-colors"
          >
            <Bell size={20} />
            {/* notification dot */}
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          </Link>

          {/* Thin divider before CTAs */}
          <span className="self-stretch w-px bg-surface" aria-hidden="true" />

          {/* Post Property — outline */}
          <Link
            href={NAV_ACTION_HREFS.postProperty}
            className="inline-flex items-center gap-1.5 border border-primary text-primary text-xs font-semibold px-4 py-2 rounded-full hover:bg-primary/5 transition-colors whitespace-nowrap"
          >
            <User size={13} aria-hidden="true" />
            Post Property
          </Link>
          {/* Register — filled */}
          <Link
            href={NAV_ACTION_HREFS.register}
            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold px-4 py-2 rounded-full transition-colors whitespace-nowrap"
          >
            <User size={13} aria-hidden="true" />
            Register
          </Link>
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
