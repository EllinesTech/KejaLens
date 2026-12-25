'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Home, Menu, UserCircle, X } from 'lucide-react';
import { NAV_HOME, NAV_SECTIONS, NAV_ACCOUNT_LINKS, NAV_ACTION_HREFS } from '../../lib/navigation';
import { ButtonLink } from '../ui/Button';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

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
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      await fetch(`${apiUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      });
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
        className="md:hidden ml-auto p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        aria-label="Toggle navigation menu"
        aria-expanded={drawerOpen}
        aria-controls={DRAWER_ID}
        onClick={() => setDrawerOpen((v) => !v)}
      >
        {drawerOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Full-width drawer panel */}
      <div
        id={DRAWER_ID}
        className={[
          'md:hidden fixed inset-x-0 top-[64px] md:top-[104px] border-t border-surface bg-white px-4 py-4 flex-col gap-3 overflow-y-auto max-h-[calc(100vh-64px)] md:max-h-[calc(100vh-104px)] z-40',
          drawerOpen ? 'flex' : 'hidden',
        ].join(' ')}
      >
        {/* Home link */}
        <a
          href={NAV_HOME.href}
          onClick={closeDrawer}
          className="text-sm font-medium text-ink-secondary hover:text-primary py-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
        >
          {NAV_HOME.label}
        </a>

        {/* Top-level sections as native <details> disclosures */}
        {NAV_SECTIONS.map((section) => {
          const open = expandedId === section.id;
          return (
            <details
              key={section.id}
              open={open}
              className="border-b border-surface"
              data-testid={`mobile-section-${section.id}`}
            >
              <summary
                className="flex items-center justify-between cursor-pointer list-none py-2 text-sm font-medium text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm [&::-webkit-details-marker]:hidden"
                onClick={(event) => {
                  event.preventDefault();
                  toggleSection(section.id);
                }}
              >
                {section.label}
                <ChevronDown
                  size={16}
                  aria-hidden="true"
                  className={
                    open
                      ? 'rotate-180 transition-transform duration-150'
                      : 'transition-transform duration-150'
                  }
                />
              </summary>
              <ul className="pb-2 pl-3 flex flex-col gap-1 border-l border-surface ml-1">
                {section.groups.flatMap((group) =>
                  group.links.map((link) => (
                    <li key={section.id + '-' + link.label}>
                      <a
                        href={link.href}
                        onClick={closeDrawer}
                        className="block py-1 text-sm text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
                      >
                        {link.label}
                      </a>
                    </li>
                  )),
                )}
                {section.footerLink ? (
                  <li>
                    <a
                      href={section.footerLink.href}
                      onClick={closeDrawer}
                      className="block py-1 text-sm font-medium text-primary hover:text-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
                    >
                      {section.footerLink.label}
                    </a>
                  </li>
                ) : null}
              </ul>
            </details>
          );
        })}

        {/* Account disclosure — only shown when authenticated */}
        {user && (
        <details
          open={expandedId === 'account'}
          className="border-b border-surface"
          data-testid="mobile-section-account"
        >
          <summary
            className="flex items-center justify-between cursor-pointer list-none py-2 text-sm font-medium text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm [&::-webkit-details-marker]:hidden"
            onClick={(event) => {
              event.preventDefault();
              toggleSection('account');
            }}
          >
            My Account
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={
                expandedId === 'account'
                  ? 'rotate-180 transition-transform duration-150'
                  : 'transition-transform duration-150'
              }
            />
          </summary>
          <ul className="pb-2 pl-3 flex flex-col gap-1 border-l border-surface ml-1">
            {NAV_ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={closeDrawer}
                  className="block py-1 text-sm text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={handleSignOut}
                className="block w-full text-left py-1 text-sm text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
              >
                Log Out
              </button>
            </li>
          </ul>
        </details>
        )}

        {/* Login link — only shown when logged out */}
        {!user && (
        <a
          href={NAV_ACTION_HREFS.login}
          onClick={closeDrawer}
          className="flex items-center gap-2 py-2 text-sm font-medium text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
        >
          <UserCircle size={16} aria-hidden="true" />
          Login
        </a>
        )}

        {/* CTA buttons */}
        <div className="pt-2 flex flex-col gap-2">
          <ButtonLink href={NAV_ACTION_HREFS.postProperty} variant="primary" size="sm">
            <Home size={13} className="mr-1" aria-hidden="true" />
            List Property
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
