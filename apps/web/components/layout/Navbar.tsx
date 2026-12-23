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
 */
export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname === href);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-surface">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-20">
        {/* Logo */}
        <a href="/" className="shrink-0" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={240}
            height={80}
            priority
            className="h-16 w-auto object-contain"
          />
        </a>

        {/* Desktop navigation (mega-menu) */}
        <MegaMenu />

        {/* Desktop action area */}
        <div className="hidden md:flex items-center gap-2">
          <ButtonLink href={NAV_ACTION_HREFS.savedProperties} variant="ghost" size="sm">
            Saved
          </ButtonLink>
          <ButtonLink href={NAV_ACTION_HREFS.account} variant="ghost" size="sm">
            Account
          </ButtonLink>
          <ButtonLink href={NAV_ACTION_HREFS.login} variant="secondary" size="sm">
            Log In
          </ButtonLink>
          <ButtonLink href={NAV_ACTION_HREFS.postProperty} variant="primary" size="sm">
            List Your Property
          </ButtonLink>
          <ButtonLink href={NAV_ACTION_HREFS.register} variant="primary" size="sm">
            Sign Up
          </ButtonLink>
        </div>

        {/* Mobile hamburger + drawer */}
        <MobileNav />
      </nav>
    </header>
  );
}
