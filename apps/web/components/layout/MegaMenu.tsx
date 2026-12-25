'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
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
  ArrowRight,
} from 'lucide-react';
import { NAV_HOME, NAV_SECTIONS, type NavSection } from '../../lib/navigation';

/**
 * Desktop navigation with one disclosure panel per top-level section.
 *
 * Layout: each panel has a left featured-image column + right columns of links.
 *
 * - Opens on mouseenter (300ms hover-intent delay) and keyboard focus,
 *   closes on mouseleave and Escape.
 * - Triggers are real <button> elements (Enter/Space toggle, Tab traversal)
 *   with aria-expanded / aria-haspopup / aria-controls wired to their panels.
 * - A click outside the navigation closes the active panel.
 * - Panels render plain <a> links at all times (CSS-hidden when closed) so
 *   crawlers and screen readers can reach every sub-category link.
 */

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
  if (l.includes('county') || l.includes('town') || l.includes('neighbour') || l.includes('mombasa') || l.includes('nakuru')) return MapPin;
  if (l.includes('guide') || l.includes('insight') || l.includes('learn') || l.includes('help')) return BookOpen;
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
    hoverTimer.current = setTimeout(() => setOpenId(id), 250);
  };

  const onTriggerLeave = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    close();
  };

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
      className="flex flex-1 items-center justify-center gap-0.5"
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
  const triggerId = 'nav-trigger-' + section.id;
  const panelId = 'nav-panel-' + section.id;

  const groupCount = section.groups.length;
  // Panel width: image column (160px) + content columns
  // 1 group → 480px, 2 groups → 580px, 3 groups → 720px
  const panelWidth =
    groupCount >= 3 ? 'w-[720px]' : groupCount === 2 ? 'w-[580px]' : 'w-[480px]';

  const gridCols =
    groupCount === 1 ? 'grid-cols-1' : groupCount === 2 ? 'grid-cols-2' : 'grid-cols-3';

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
            ? 'text-primary bg-primary/[0.07]'
            : 'text-ink-secondary hover:text-primary hover:bg-primary/[0.05]',
        ].join(' ')}
      >
        {section.label}
        <ChevronDown
          size={10}
          aria-hidden="true"
          className={[
            'transition-transform duration-200',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {/* Dropdown panel */}
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 max-w-[calc(100vw-2rem)]',
          panelWidth,
          'transition-all duration-200 ease-out',
          'rounded-2xl overflow-hidden',
          'shadow-[0_24px_64px_rgba(0,0,0,0.45)]',
          open
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none -translate-y-1',
        ].join(' ')}
      >
        {/* Gold accent top border */}
        <div className="h-[3px] w-full bg-brand-gold" />

        {/* Panel body */}
        <div className="flex bg-[#0d4a2a]">

          {/* ── Left: Featured image column ── */}
          {section.featuredImage && (
            <div className="w-[160px] shrink-0 relative overflow-hidden">
              <Image
                src={section.featuredImage}
                alt={section.featuredImageAlt ?? section.panelHeading}
                fill
                sizes="160px"
                className="object-cover"
                loading="lazy"
              />
              {/* Gradient overlay so text is readable if ever added */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#0d4a2a]/80 via-transparent to-transparent" />
              {/* Category label at bottom of image */}
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-brand-gold leading-tight">
                  {section.label}
                </p>
                {section.panelSubheading && (
                  <p className="text-[8px] text-white/60 mt-0.5 leading-tight">
                    {section.panelSubheading}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ── Right: Links content ── */}
          <div className="flex-1 min-w-0 px-5 pt-4 pb-5">
            {/* Panel heading */}
            <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-brand-gold/70 mb-3.5">
              {section.panelHeading}
            </p>

            {/* Link groups grid */}
            <div className={['grid gap-x-5 gap-y-4', gridCols].join(' ')}>
              {section.groups.map((group) => (
                <div key={group.heading}>
                  <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-brand-gold/50 mb-1.5">
                    {group.heading}
                  </p>
                  <ul className="flex flex-col gap-0">
                    {group.links.map((link) => {
                      const Icon = getLinkIcon(link.label);
                      return (
                        <li key={`${section.id}-${link.label}`}>
                          <a
                            href={link.href}
                            className={[
                              'flex items-center gap-2 px-2 py-1.5 rounded-md',
                              'text-[12px] text-white/75 hover:text-white hover:bg-white/[0.09]',
                              'border-l-2 border-transparent hover:border-brand-gold',
                              'transition-all duration-150',
                              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a]',
                              'group',
                            ].join(' ')}
                          >
                            <Icon
                              size={12}
                              className="shrink-0 text-brand-gold/50 group-hover:text-brand-gold transition-colors duration-150"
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

            {/* Footer CTA */}
            {section.footerLink && (
              <div className="mt-4 pt-3 border-t border-white/10">
                <a
                  href={section.footerLink.href}
                  className={[
                    'inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-gold hover:text-white',
                    'transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-[#0d4a2a]',
                  ].join(' ')}
                >
                  {section.footerLink.label}
                  <ArrowRight size={12} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
