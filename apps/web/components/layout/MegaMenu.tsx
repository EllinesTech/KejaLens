'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  Home,
  Building2,
  BedDouble,
  TreePalm,
  Landmark,
  Store,
  Warehouse,
  Trees,
  MapPin,
  BookOpen,
  TrendingUp,
  Briefcase,
  Hotel,
  Star,
  Layers,
  Users,
  Coffee,
  Calendar,
  Compass,
  Gem,
  ChevronDown,
} from 'lucide-react';
import { NAV_HOME, NAV_SECTIONS, NAV_ACCOUNT_LINKS, NAV_ACTION_HREFS, type NavSection } from '../../lib/navigation';

/**
 * Desktop navigation with one disclosure panel per top-level section.
 *
 * - Opens on mouseenter (with 300ms hover-intent delay) and keyboard focus,
 *   closes on mouseleave and Escape.
 * - Triggers are real buttons (Enter/Space toggle, Tab/Shift-Tab traversal)
 *   with aria-expanded / aria-haspopup / aria-controls wired to their panels.
 * - Clicking or tapping one trigger closes any other open panel, and a tap
 *   outside the navigation closes the active panel, so nothing is hover-only.
 * - Panels render plain <a> links at all times (CSS-hidden when closed) so
 *   crawlers and screen readers can reach every sub-category link.
 */

/** Map link labels to lucide-react icon components. Falls back to Home if no match. */
function getLinkIcon(label: string): React.ComponentType<{ size?: number; className?: string }> {
  const l = label.toLowerCase();
  if (l.includes('bedsitter') || l.includes('studio')) return BedDouble;
  if (l.includes('apartment') || l.includes('flat') || l.includes('serviced')) return Building2;
  if (l.includes('bungalow') || l.includes('house') || l.includes('standalone') || l.includes('home')) return Home;
  if (l.includes('villa') || l.includes('mansion') || l.includes('luxury')) return Gem;
  if (l.includes('townhouse') || l.includes('maisonette')) return Landmark;
  if (l.includes('shared') || l.includes('student')) return Users;
  if (l.includes('gated') || l.includes('estate') || l.includes('development')) return Layers;
  if (l.includes('off-plan') || l.includes('new')) return Star;
  if (l.includes('holiday') || l.includes('cottage') || l.includes('lodge')) return TreePalm;
  if (l.includes('weekend') || l.includes('monthly')) return Calendar;
  if (l.includes('furnished')) return Coffee;
  if (l.includes('office')) return Briefcase;
  if (l.includes('shop') || l.includes('retail')) return Store;
  if (l.includes('warehouse') || l.includes('godown') || l.includes('industrial')) return Warehouse;
  if (l.includes('hotel') || l.includes('hospitality')) return Hotel;
  if (l.includes('commercial building') || l.includes('portfolio')) return Building2;
  if (l.includes('plot') || l.includes('land') || l.includes('agricultural') || l.includes('mixed-use')) return Trees;
  if (l.includes('county') || l.includes('town') || l.includes('neighbour')) return MapPin;
  if (l.includes('guide') || l.includes('insight') || l.includes('learn')) return BookOpen;
  if (l.includes('market') || l.includes('investment')) return TrendingUp;
  if (l.includes('explore') || l.includes('discover')) return Compass;
  return Home;
}

export function MegaMenu() {
  const [openId, setOpenId] = useState<string | null>(null);
  const navRef = useRef<HTMLUListElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();

  const close = () => setOpenId(null);
  const toggle = (id: string) => setOpenId((current) => (current === id ? null : id));

  const onTriggerEnter = (id: string) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpenId(id), 300);
  };

  const onTriggerLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    close();
  };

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
      onMouseLeave={onTriggerLeave}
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
          onTriggerEnter={() => onTriggerEnter(section.id)}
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
        onTriggerEnter={() => onTriggerEnter('account')}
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
          'flex items-center gap-1',
          active || open
            ? 'text-primary bg-primary/[0.07] rounded-md'
            : 'text-ink-secondary hover:text-primary hover:bg-primary/[0.05] rounded-md',
        ].join(' ')}
      >
        Account
        <ChevronDown
          size={10}
          aria-hidden="true"
          className={[
            'transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 w-80 max-w-[calc(100vw-2rem)]',
          'bg-[#0E2A1E] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.4)] rounded-xl px-5 py-4',
          open ? 'block' : 'hidden',
        ].join(' ')}
      >
        <p className="text-xs uppercase tracking-wider text-white/40 mb-3">Your KejaLens account</p>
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
                  'flex items-center gap-2 px-2 py-2 rounded-md',
                  'text-sm border-l-2 border-transparent transition-all duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-[#0E2A1E]',
                  link.href === NAV_ACTION_HREFS.savedProperties && savedActive
                    ? 'text-primary font-medium'
                    : 'text-white/80 hover:text-white hover:bg-white/[0.08] hover:border-primary',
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

  // Wider panels for sections with more groups
  const isWide = section.groups.length >= 3;
  const panelWidth = isWide ? 'w-[640px]' : section.groups.length === 2 ? 'w-[480px]' : 'w-[380px]';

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
          'flex items-center gap-1',
          active || open
            ? 'text-primary bg-primary/[0.07] rounded-md'
            : 'text-ink-secondary hover:text-primary hover:bg-primary/[0.05] rounded-md',
        ].join(' ')}
      >
        {section.label}
        <ChevronDown
          size={10}
          aria-hidden="true"
          className={[
            'transition-transform duration-150',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {/* Dropdown panel — always in DOM for crawlers, visually toggled */}
      <div
        id={panelId}
        aria-labelledby={triggerId}
        style={
          open
            ? {
                opacity: 1,
                transform: 'translateY(0)',
                pointerEvents: 'auto',
                visibility: 'visible',
              }
            : {
                opacity: 0,
                transform: 'translateY(-8px)',
                pointerEvents: 'none',
                visibility: 'hidden',
              }
        }
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 max-w-[calc(100vw-2rem)]',
          panelWidth,
          'transition-[opacity,transform] duration-200 ease-out',
          // Dark panel
          'rounded-xl overflow-hidden',
          'shadow-[0_20px_60px_rgba(0,0,0,0.4)]',
        ].join(' ')}
      >
        {/* Accent top border */}
        <div className="h-[3px] w-full bg-primary" />

        {/* Panel body */}
        <div className="bg-[#0E2A1E] px-6 pt-5 pb-6">
          {/* Panel heading — Fix 1: text-white/40 instead of text-primary */}
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40 mb-4">
            {section.panelHeading}
          </p>

          {/* Groups in a responsive column grid */}
          <div
            className={[
              'grid gap-x-6 gap-y-5',
              section.groups.length === 1
                ? 'grid-cols-1'
                : section.groups.length === 2
                  ? 'grid-cols-2'
                  : 'grid-cols-3',
            ].join(' ')}
          >
            {section.groups.map((group) => (
              <div key={group.heading}>
                {/* Fix 2: text-white/30 text-[9px] instead of text-green-700/70 */}
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-white/30 mb-2">
                  {group.heading}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {group.links.map((link) => {
                    const Icon = getLinkIcon(link.label);
                    return (
                      <li key={`${section.id}-${link.label}`}>
                        <a
                          href={link.href}
                          className={[
                            'flex items-center gap-2 px-2 py-2 rounded-md',
                            // Fix 4: text-white/80, hover:bg-white/[0.08], border-l-2 border-transparent hover:border-primary
                            'text-sm text-white/80 hover:text-white hover:bg-white/[0.08]',
                            'border-l-2 border-transparent hover:border-primary',
                            'transition-all duration-150',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-[#0E2A1E]',
                            'group',
                          ].join(' ')}
                        >
                          {/* Fix 3: text-primary/60 instead of text-green-600 */}
                          <Icon
                            size={13}
                            className="shrink-0 text-primary/60 group-hover:text-primary transition-colors duration-150"
                          />
                          <span>{link.label}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          {/* Footer link */}
          {section.footerLink ? (
            <div className="mt-5 pt-4 border-t border-white/10">
              <a
                href={section.footerLink.href}
                className={[
                  'inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-primary-hover',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-[#0E2A1E]',
                ].join(' ')}
              >
                {section.footerLink.label}
                <span aria-hidden="true" className="text-base leading-none">→</span>
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </li>
  );
}
