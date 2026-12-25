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
  LayoutDashboard,
  Heart,
  Search,
  Settings,
  LogOut,
  List,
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

/** Map account link labels to icons. */
function getAccountLinkIcon(label: string): React.ComponentType<{ size?: number; className?: string }> {
  const l = label.toLowerCase();
  if (l.includes('dashboard')) return LayoutDashboard;
  if (l.includes('properties') && l.includes('my')) return List;
  if (l.includes('saved') && l.includes('searches')) return Search;
  if (l.includes('saved')) return Heart;
  if (l.includes('settings')) return Settings;
  if (l.includes('log out') || l.includes('logout')) return LogOut;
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

  return (
    <ul
      ref={navRef}
      className="flex flex-1 items-center justify-center gap-1"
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

      {/* Account dropdown — authenticated user menu */}
      <AccountMenuSection
        open={openId === 'account'}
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

interface AccountMenuSectionProps {
  open: boolean;
  onTriggerClick: () => void;
  onTriggerEnter: () => void;
  onTriggerEscape: () => void;
}

function AccountMenuSection({
  open,
  onTriggerClick,
  onTriggerEnter,
  onTriggerEscape,
}: AccountMenuSectionProps) {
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
          open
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

      {/* Account panel — toggled via hidden class */}
      <div
        id={panelId}
        aria-labelledby={triggerId}
        className={[
          'absolute right-0 top-full z-50 w-52',
          'transition-[opacity,transform] duration-200 ease-out',
          'rounded-xl overflow-hidden',
          'shadow-[0_20px_60px_rgba(0,0,0,0.4)]',
          open ? '' : 'hidden',
        ].join(' ')}
      >
        <div className="h-[3px] w-full bg-[#c4913a]" />
        <div className="bg-[#111827] py-2">
          <ul className="flex flex-col">
            {NAV_ACCOUNT_LINKS.map((link) => {
              const Icon = getAccountLinkIcon(link.label);
              return (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className={[
                      'flex items-center gap-2.5 px-4 py-2.5',
                      'text-sm text-white/75 hover:text-white hover:bg-white/[0.06]',
                      'border-l-2 border-transparent hover:border-[#c4913a]',
                      'transition-all duration-150',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]',
                      'group',
                    ].join(' ')}
                  >
                    <Icon
                      size={13}
                      className="shrink-0 text-[#c4913a]/60 group-hover:text-[#c4913a] transition-colors duration-150"
                    />
                    <span>{link.label}</span>
                  </a>
                </li>
              );
            })}
            {/* Log Out — always at the bottom */}
            <li className="mt-1 pt-1 border-t border-white/10">
              <a
                href="/logout"
                className={[
                  'flex items-center gap-2.5 px-4 py-2.5',
                  'text-sm text-white/75 hover:text-white hover:bg-white/[0.06]',
                  'border-l-2 border-transparent hover:border-red-400',
                  'transition-all duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]',
                  'group',
                ].join(' ')}
              >
                <LogOut
                  size={13}
                  className="shrink-0 text-[#c4913a]/60 group-hover:text-red-400 transition-colors duration-150"
                />
                <span>Log Out</span>
              </a>
            </li>
          </ul>
        </div>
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

      {/* Dropdown panel — toggled via hidden class */}
      <div
        id={panelId}
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 max-w-[calc(100vw-2rem)]',
          panelWidth,
          'transition-[opacity,transform] duration-200 ease-out',
          'rounded-xl overflow-hidden',
          'shadow-[0_20px_60px_rgba(0,0,0,0.4)]',
          open ? '' : 'hidden',
        ].join(' ')}
      >
        {/* Accent top border — gold, echoing the hero eyebrow */}
        <div className="h-[3px] w-full bg-[#c4913a]" />

        {/* Panel body — near-black so it reads clearly against any page bg */}
        <div className="bg-[#111827] px-6 pt-5 pb-6">
          {/* Panel heading — gold, dimmed */}
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#c4913a]/70 mb-4">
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
                {/* Group subheading — gold, more dimmed */}
                <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[#c4913a]/50 mb-2">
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
                            'text-sm text-white/75 hover:text-white hover:bg-white/[0.06]',
                            'border-l-2 border-transparent hover:border-[#c4913a]',
                            'transition-all duration-150',
                            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]',
                            'group',
                          ].join(' ')}
                        >
                          <Icon
                            size={13}
                            className="shrink-0 text-[#c4913a]/60 group-hover:text-[#c4913a] transition-colors duration-150"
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
                  'inline-flex items-center gap-1.5 text-xs font-semibold text-[#c4913a] hover:text-[#d4a44a]',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]',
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
