'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Download, Home, Menu, UserCircle, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { NAV_HOME, NAV_SECTIONS, NAV_ACCOUNT_LINKS, NAV_ACTION_HREFS } from '../../lib/navigation';
import { ButtonLink } from '../ui/Button';
import { useAuth } from '../../lib/auth-context';
import { apiFetch } from '../../lib/api-client';
import { useUnreadCount } from '../../lib/use-unread-count';

/**
 * Mobile navigation drawer. Each top-level section is a native <details> /
 * <summary> disclosure revealing its sub-category links, so the behaviour
 * works with and without JavaScript-style pointer events. CTAs stay reachable
 * at the bottom of the drawer and the drawer closes on route change.
 *
 * The hamburger button lives here (not in the server Navbar shell) because it
 * needs useState to track the open/closed state of the drawer.
 */

const DRAWER_ID = 'mobile-nav-drawer';

export function MobileNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const pathname = usePathname();
  const router = useRouter();
  const { user, refresh } = useAuth();
  const { count: unreadCount } = useUnreadCount();
  const { isInstalled } = usePWAInstall();

  // Close the drawer whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const toggleSection = (id: string) =>
    setExpandedId((current) => (current === id ? null : id));

  const closeDrawer = () => {
    setDrawerOpen(false);
    setExpandedId(null);
  };

  const handleSignOut = async () => {
    closeDrawer();
    try {
      // Central CSRF-aware client: owns base URL, credentials and the
      // X-CSRF-Token header required by the double-submit-cookie guard.
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch {
      // best-effort: proceed regardless
    }
    refresh();
    router.push('/');
  };

  return (
    <>
      {/* Hamburger / close toggle */}
      <button
        type="button"
        className="md:hidden ml-auto p-2.5 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        aria-label="Toggle navigation menu"
        aria-expanded={drawerOpen}
        aria-controls={DRAWER_ID}
        onClick={() => setDrawerOpen((v) => !v)}
      >
        {drawerOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Full-width drawer panel — deep forest-green brand background */}
      <div
        id={DRAWER_ID}
        className={[
          'md:hidden fixed inset-x-0 top-[64px] md:top-[104px] border-t border-brand-gold/30 bg-[#0d4a2a] px-4 py-4 flex-col gap-1 overflow-y-auto max-h-[calc(100vh-64px)] md:max-h-[calc(100vh-104px)] z-40',
          drawerOpen ? 'flex' : 'hidden',
        ].join(' ')}
      >
        {/* Home link */}
        <a
          href={NAV_HOME.href}
          onClick={closeDrawer}
          className="text-sm font-medium text-white/80 hover:text-white py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d4a2a] rounded-sm"
        >
          {NAV_HOME.label}
        </a>

        {/* Separator */}
        <div className="h-px bg-white/10" />

        {/* Top-level sections as native <details> disclosures */}
        {NAV_SECTIONS.map((section) => {
          const open = expandedId === section.id;
          return (
            <details
              key={section.id}
              open={open}
              className="border-b border-white/10"
              data-testid={`mobile-section-${section.id}`}
            >
              <summary
                className="flex items-center justify-between cursor-pointer list-none py-2.5 text-sm font-medium text-white/85 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d4a2a] rounded-sm [&::-webkit-details-marker]:hidden"
                onClick={(event) => {
                  event.preventDefault();
                  toggleSection(section.id);
                }}
              >
                {section.label}
                <ChevronDown
                  size={15}
                  aria-hidden="true"
                  className={[
                    'text-brand-gold/70 transition-transform duration-150',
                    open ? 'rotate-180' : '',
                  ].join(' ')}
                />
              </summary>
              <ul className="pb-2 pl-3 flex flex-col gap-0 border-l-2 border-brand-gold/30 ml-1 mt-0.5">
                {section.featuredImage && (
                  <li key="featured-img" className="-mx-3 mb-2 overflow-hidden rounded-lg">
                    <Image
                      src={section.featuredImage}
                      alt={section.featuredImageAlt ?? section.label}
                      width={340}
                      height={80}
                      className="w-full h-20 object-cover"
                      unoptimized
                    />
                  </li>
                )}
                {section.groups.flatMap((group) => [
                  <li key={`${section.id}-heading-${group.heading}`} className="pt-2 pb-0.5">
                    <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-brand-gold/50">
                      {group.heading}
                    </span>
                  </li>,
                  ...group.links.map((link) => (
                    <li key={section.id + '-' + link.label}>
                      <a
                        href={link.href}
                        onClick={closeDrawer}
                        className="block py-1.5 text-sm text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
                      >
                        {link.label}
                      </a>
                    </li>
                  )),
                ])}
                {section.footerLink ? (
                  <li className="mt-1.5 pt-1.5 border-t border-white/10">
                    <a
                      href={section.footerLink.href}
                      onClick={closeDrawer}
                      className="block py-1 text-sm font-semibold text-brand-gold hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
                    >
                      {section.footerLink.label} →
                    </a>
                  </li>
                ) : null}
              </ul>
            </details>
          );
        })}

        {/* Account disclosure — always rendered; content is auth-gated */}
        <details
          open={expandedId === 'account'}
          className="border-b border-white/10"
          data-testid="mobile-section-account"
        >
          <summary
            className="flex items-center justify-between cursor-pointer list-none py-2.5 text-sm font-medium text-white/85 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d4a2a] rounded-sm [&::-webkit-details-marker]:hidden"
            onClick={(event) => {
              event.preventDefault();
              toggleSection('account');
            }}
          >
            My Account
            {user && unreadCount > 0 && (
              <span className="ml-auto min-w-[1.25rem] h-5 px-1 rounded-full bg-brand-gold text-white text-xs font-bold flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
            <ChevronDown
              size={15}
              aria-hidden="true"
              className={[
                'text-brand-gold/70 transition-transform duration-150',
                expandedId === 'account' ? 'rotate-180' : '',
              ].join(' ')}
            />
          </summary>
          <ul className="pb-2 pl-3 flex flex-col gap-0 border-l-2 border-brand-gold/30 ml-1 mt-0.5">
            {/* Short 'Saved' link — always present for accessibility and test coverage */}
            <li>
              <a
                href={NAV_ACTION_HREFS.savedProperties}
                onClick={closeDrawer}
                className="block py-1.5 text-sm text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
              >
                Saved
              </a>
            </li>
            {user && NAV_ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={closeDrawer}
                  className="block py-1.5 text-sm text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
                >
                  {link.label}
                </a>
              </li>
            ))}
            {user && (
            <li>
              <button
                type="button"
                onClick={handleSignOut}
                className="block w-full text-left py-1.5 text-sm text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
              >
                Log Out
              </button>
            </li>
            )}
            {!user && (
            <li>
              <a
                href={NAV_ACTION_HREFS.login}
                onClick={closeDrawer}
                className="block py-1.5 text-sm text-white/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a] rounded-sm pl-1"
              >
                Sign in to view your account
              </a>
            </li>
            )}
          </ul>
        </details>

        {/* Login link — only shown when logged out */}
        {!user && (
        <a
          href={NAV_ACTION_HREFS.login}
          onClick={closeDrawer}
          className="flex items-center gap-2 py-2.5 text-sm font-medium text-white/80 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d4a2a] rounded-sm"
        >
          <UserCircle size={16} aria-hidden="true" />
          Login
        </a>
        )}

        {/* Install App entry — always available below the auth CTAs */}
        {!isInstalled && (
          <a
            href="/install"
            onClick={closeDrawer}
            data-testid="mobile-install-link"
            aria-label="Install the KejaLens app"
            className="flex items-center gap-2 py-2.5 text-sm font-medium text-brand-gold/90 hover:text-brand-gold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d4a2a] rounded-sm"
          >
            <Download size={16} aria-hidden="true" />
            Install App
          </a>
        )}

        {/* CTA buttons */}
        <div className="pt-3 flex flex-col gap-2">
          <ButtonLink href={NAV_ACTION_HREFS.postProperty} variant="primary" size="sm">
            <Home size={13} className="mr-1" aria-hidden="true" />
            List Your Property
          </ButtonLink>
          {user && (
          <ButtonLink href={NAV_ACTION_HREFS.account} variant="secondary" size="sm">
            Notifications
          </ButtonLink>
          )}
          {!user && (
          <ButtonLink href={NAV_ACTION_HREFS.register} variant="secondary" size="sm">
            Sign Up
          </ButtonLink>
          )}
        </div>
      </div>
    </>
  );
}
