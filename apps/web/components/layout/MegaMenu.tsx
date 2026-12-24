'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { NAV_HOME, NAV_SECTIONS, NAV_ACTION_HREFS, type NavSection } from '../../lib/navigation';

/**
 * Desktop navigation with one disclosure panel per top-level section.
 *
 * - Opens on mouseenter and keyboard focus, closes on mouseleave and Escape.
 * - Triggers are real buttons (Enter/Space toggle, Tab/Shift-Tab traversal)
 *   with aria-expanded / aria-haspopup / aria-controls wired to their panels.
 * - Clicking or tapping one trigger closes any other open panel, and a tap
 *   outside the navigation closes the active panel, so nothing is hover-only.
 * - Panels render plain <a> links at all times (CSS-hidden when closed) so
 *   crawlers and screen readers can reach every sub-category link.
 */

export function MegaMenu() {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();

  const close = () => setOpenId(null);
  const toggle = (id: string) => setOpenId((current) => (current === id ? null : id));

  // Close the active panel when focus moves outside the navigation.
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) close();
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
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);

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
            document.getElementById(`nav-trigger-${section.id}`)?.focus();
          }}
        />
      ))}

      {/* Saved and Account sit in the nav flow so the CTA area stays compact */}
      <li>
        <a
          href={NAV_ACTION_HREFS.savedProperties}
          aria-current={savedActive ? 'page' : undefined}
          className={[
            'block px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            savedActive ? 'text-primary border-b-2 border-primary' : 'text-ink-secondary hover:text-primary',
          ].join(' ')}
        >
          Saved
        </a>
      </li>
      <li>
        <a
          href={NAV_ACTION_HREFS.account}
          aria-current={accountActive ? 'page' : undefined}
          className={[
            'block px-2.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            accountActive ? 'text-primary border-b-2 border-primary' : 'text-ink-secondary hover:text-primary',
          ].join(' ')}
        >
          Account
        </a>
      </li>
    </ul>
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
  const triggerId = `nav-trigger-${section.id}`;
  const panelId = `nav-panel-${section.id}`;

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
                  <li key={`${section.id}-${link.label}`}>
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
