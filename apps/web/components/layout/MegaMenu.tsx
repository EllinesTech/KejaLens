'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { NAV_HOME, NAV_SECTIONS, NAV_ACCOUNT_LINKS, NAV_ACTION_HREFS, type NavSection } from '../../lib/navigation';

/**
 * Desktop navigation with one disclosure panel per top-level section.
 *
 * Keyboard / pointer behaviour:
 * - Opens on mouseenter (hover) and onFocus (keyboard Tab into trigger).
 * - Closes on the ul's mouseleave, Escape key, and when focus leaves the nav.
 * - Clicking or tapping a trigger button toggles its panel; tapping another
 *   trigger closes the first (only one panel is open at a time).
 * - Tapping outside the navigation closes the active panel via a document
 *   pointerdown listener that checks !navRef.contains(event.target).
 *
 * Crawlability:
 * - All <a> links render in the DOM at all times; panels are CSS-hidden
 *   (display:none) rather than conditionally rendered, so search crawlers and
 *   screen readers reach every sub-category link even when panels are closed.
 *
 * ARIA:
 * - Each trigger button carries aria-expanded, aria-haspopup="true" and
 *   aria-controls pointing at the matching panel id.
 * - Panels use aria-labelledby pointing back at the trigger.
 *
 * Touch (task 3.5):
 * - On touch devices the same onClick toggle handler fires; opening one panel
 *   closes others because openId is a single-value state.
 * - The document pointerdown listener (which fires for touchstart on
 *   pointer-capable touch devices) handles outside-tap close, checking
 *   !navRef.current.contains(event.target).
 */

export function MegaMenu() {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();

  const close = () => setOpenId(null);
  const toggle = (id: string) => setOpenId((current) => (current === id ? null : id));

  // Close the active panel when a pointer event lands outside the nav, and
  // close on Escape from anywhere on the page.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        close();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');

  const savedActive = isActive(NAV_ACTION_HREFS.savedProperties);
  const accountActive = isActive(NAV_ACTION_HREFS.account);

  return (
    <ul
      ref={navRef}
      className="hidden md:flex items-center gap-0.5"
      onMouseLeave={close}
    >
      <li>
        <a
          href={NAV_HOME.href}
          aria-current={isActive(NAV_HOME.href) ? 'page' : undefined}
          className={[
            'block px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            isActive(NAV_HOME.href)
              ? 'text-primary border-b-2 border-primary'
              : 'text-ink-secondary hover:text-primary',
          ].join(' ')}
        >
          {NAV_HOME.label}
        </a>
      </li>

      {NAV_SECTIONS.map((section) => (
        <NavMenuSection
          key={section.id}
          section={section}
          open={openId === section.id}
          active={isActive(section.href)}
          onTriggerClick={() => toggle(section.id)}
          onTriggerEnter={() => setOpenId(section.id)}
          onTriggerEscape={() => {
            close();
            const el = document.getElementById('nav-trigger-' + section.id);
            if (el) el.focus();
          }}
        />
      ))}

      {/* Account hosts Saved (and other account destinations) in a dropdown so
          the top-level nav stays compact and the logo gets room to breathe */}
      <AccountMenu
        open={openId === 'account'}
        active={accountActive}
        savedActive={savedActive}
        onTriggerClick={() => toggle('account')}
        onTriggerEnter={() => setOpenId('account')}
        onTriggerEscape={() => {
          close();
          const el = document.getElementById('nav-trigger-account');
          if (el) el.focus();
        }}
      />
    </ul>
  );
}

interface AccountMenuProps {
  open: boolean;
  active: boolean;
  savedActive: boolean;
  onTriggerClick: () => void;
  onTriggerEnter: () => void;
  onTriggerEscape: () => void;
}

/**
 * Account disclosure. Mirrors NavMenuSection's hover/focus/Escape/outside-tap
 * behaviour but lists account destinations (including Saved) instead of
 * property sub-categories.
 */
function AccountMenu({
  open,
  active,
  savedActive,
  onTriggerClick,
  onTriggerEnter,
  onTriggerEscape,
}: AccountMenuProps) {
  const triggerId = 'nav-trigger-account';
  const panelId = 'nav-panel-account';

  return (
    <li className="relative">
      <button
        type="button"
        id={triggerId}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={onTriggerClick}
        onMouseEnter={onTriggerEnter}
        onFocus={onTriggerEnter}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onTriggerEscape();
          }
        }}
        className={[
          'px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          active || open ? 'text-primary' : 'text-ink-secondary hover:text-primary',
        ].join(' ')}
      >
        Account
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 w-80 max-w-[calc(100vw-2rem)]',
          'bg-white border border-surface shadow-lg rounded-b-2xl px-5 py-4',
          open ? 'block' : 'hidden',
        ].join(' ')}
      >
        <p className="text-xs uppercase tracking-wider text-muted mb-3">Your KejaLens account</p>
        <ul>
          {NAV_ACCOUNT_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                aria-current={
                  link.href === NAV_ACTION_HREFS.savedProperties && savedActive
                    ? 'page'
                    : undefined
                }
                className={[
                  'block py-1 text-sm transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm',
                  link.href === NAV_ACTION_HREFS.savedProperties && savedActive
                    ? 'text-primary font-medium'
                    : 'text-ink-secondary hover:text-primary',
                ].join(' ')}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

interface NavMenuSectionProps {
  section: NavSection;
  open: boolean;
  active: boolean;
  onTriggerClick: () => void;
  onTriggerEnter: () => void;
  onTriggerEscape: () => void;
}

function NavMenuSection({
  section,
  open,
  active,
  onTriggerClick,
  onTriggerEnter,
  onTriggerEscape,
}: NavMenuSectionProps) {
  const triggerId = 'nav-trigger-' + section.id;
  const panelId = 'nav-panel-' + section.id;

  return (
    <li className="relative">
      <button
        type="button"
        id={triggerId}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls={panelId}
        onClick={onTriggerClick}
        onMouseEnter={onTriggerEnter}
        onFocus={onTriggerEnter}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onTriggerEscape();
          }
        }}
        className={[
          'px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
          active || open ? 'text-primary' : 'text-ink-secondary hover:text-primary',
        ].join(' ')}
      >
        {section.label}
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 w-80 max-w-[calc(100vw-2rem)]',
          'bg-white border border-surface shadow-lg rounded-b-2xl px-5 py-4',
          open ? 'block' : 'hidden',
        ].join(' ')}
      >
        <p className="text-xs uppercase tracking-wider text-muted mb-3">
          {section.panelHeading}
        </p>
        <div className="flex flex-col gap-4">
          {section.groups.map((group) => (
            <div key={group.heading}>
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-secondary mb-1">
                {group.heading}
              </p>
              <ul>
                {group.links.map((link) => (
                  <li key={section.id + '-' + link.label}>
                    <a
                      href={link.href}
                      className="block py-1 text-sm text-ink-secondary hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        {section.footerLink ? (
          <a
            href={section.footerLink.href}
            className="mt-4 pt-3 border-t border-surface block text-sm font-medium text-primary hover:text-primary-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-sm"
          >
            {section.footerLink.label}
          </a>
        ) : null}
      </div>
    </li>
  );
}
