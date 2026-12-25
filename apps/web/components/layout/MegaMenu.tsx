'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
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
  ArrowRight,
} from 'lucide-react';
import { NAV_HOME, NAV_SECTIONS, type NavSection } from '../../lib/navigation';

/**
 * Premium desktop mega-menu.
 *
 * Each panel has a two-column layout:
 *   Left  — featured property image with section label overlay (w-48, fixed)
 *   Right — forest-green content area: gold heading, link columns, gold CTA row
 *
 * Open/close state uses both `hidden` (for test assertions) and
 * `opacity-0 pointer-events-none` (for smooth CSS transition).
 *
 * Hover intent: 300 ms delay on mouseenter, immediate close on mouseleave of
 * the outer <ul> so moving from trigger into the panel doesn't close it.
 * Keyboard: Escape closes and returns focus to the trigger.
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
    hoverTimer.current = setTimeout(() => setOpenId(id), 300);
  };

  const onNavLeave = () => {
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
      className="flex flex-1 items-center justify-center gap-1"
      onMouseLeave={onNavLeave}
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

  // Panel width based on number of groups (image column is always 192px)
  const panelWidth =
    section.groups.length >= 3
      ? 'w-[720px]'
      : section.groups.length === 2
        ? 'w-[560px]'
        : 'w-[440px]';

  const hasImage = Boolean(section.featuredImage);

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
            'transition-transform duration-200',
            open ? 'rotate-180' : '',
          ].join(' ')}
        />
      </button>

      {/*
        Panel — `hidden` class when closed satisfies test assertions;
        opacity/pointer-events provide the smooth CSS transition.
      */}
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        className={[
          'absolute left-1/2 -translate-x-1/2 top-full z-50 max-w-[calc(100vw-2rem)]',
          panelWidth,
          'transition-all duration-200 ease-out',
          'rounded-xl overflow-hidden',
          'shadow-[0_24px_64px_rgba(0,0,0,0.45)]',
          open
            ? 'opacity-100 pointer-events-auto translate-y-0'
            : 'opacity-0 pointer-events-none -translate-y-1 hidden',
        ].join(' ')}
      >
        {/* Gold accent top border */}
        <div className="h-[3px] w-full bg-brand-gold flex-shrink-0" />

        {/* Panel body */}
        <div className="flex bg-brand-forest">

          {/* ── Left: featured image column ── */}
          {hasImage && (
            <div className="w-48 shrink-0 relative overflow-hidden">
              <Image
                src={section.featuredImage!}
                alt={section.featuredImageAlt ?? section.label}
                fill
                className="object-cover"
                sizes="192px"
                unoptimized
              />
              {/* Dark gradient + label overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <p className="text-brand-gold font-serif italic text-sm leading-tight">
                  {section.panelSubheading ?? section.label}
                </p>
              </div>
            </div>
          )}

          {/* ── Right: content area ── */}
          <div className="flex-1 min-w-0 px-6 pt-5 pb-6 flex flex-col">

            {/* Panel heading */}
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-gold/80 mb-4">
              {section.panelHeading}
            </p>

            {/* Link groups grid */}
            <div
              className={[
                'grid gap-x-6 gap-y-5 flex-1',
                section.groups.length === 1
                  ? 'grid-cols-1'
                  : section.groups.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-3',
              ].join(' ')}
            >
              {section.groups.map((group) => (
                <div key={group.heading}>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-brand-gold/60 mb-2">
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
                              'flex items-center gap-2 px-2 py-2 rounded-md group',
                              'text-sm text-brand-ivory/80 hover:text-brand-ivory hover:bg-white/[0.08]',
                              'border-l-2 border-transparent hover:border-brand-gold',
                              'transition-all duration-150',
                              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                              'focus-visible:ring-offset-1 focus-visible:ring-offset-brand-forest',
                            ].join(' ')}
                          >
                            <Icon
                              size={13}
                              className="shrink-0 text-brand-gold/60 group-hover:text-brand-gold transition-colors duration-150"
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
              <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                <a
                  href={section.footerLink.href}
                  className={[
                    'inline-flex items-center gap-1.5 text-xs font-semibold text-brand-gold hover:text-brand-gold/80',
                    'transition-colors duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold',
                    'focus-visible:ring-offset-1 focus-visible:ring-offset-brand-forest',
                  ].join(' ')}
                >
                  {section.footerLink.label}
                  <span aria-hidden="true" className="text-base leading-none">→</span>
                </a>

                <a
                  href={section.href}
                  className={[
                    'inline-flex items-center gap-1.5',
                    'bg-brand-gold text-brand-forest text-xs font-semibold',
                    'px-3 py-1.5 rounded-full',
                    'hover:opacity-90 transition-opacity duration-150',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white',
                    'focus-visible:ring-offset-1 focus-visible:ring-offset-brand-forest',
                    'whitespace-nowrap',
                  ].join(' ')}
                >
                  Browse all
                  <ArrowRight size={11} aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
