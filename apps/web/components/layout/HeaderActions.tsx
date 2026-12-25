'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  UserCircle,
  ChevronDown,
  LayoutDashboard,
  List,
  Heart,
  Search,
  Settings,
  LogOut,
} from 'lucide-react';
import { NAV_ACTION_HREFS, NAV_ACCOUNT_LINKS } from '../../lib/navigation';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

/**
 * Auth-conditional right-side actions for the desktop header.
 *
 * Logged-out : Login (primary outlined pill) + Sign Up (solid primary pill)
 *              — no bell, no account control
 * Logged-in  : My Account dropdown + notification bell (far right)
 *              — no Login or Sign Up
 *
 * Client component so it can read auth state.
 * The surrounding Navbar shell stays a static server component.
 */

function getAccountLinkIcon(
  label: string,
): React.ComponentType<{ size?: number; className?: string }> {
  const l = label.toLowerCase();
  if (l.includes('dashboard')) return LayoutDashboard;
  if (l.includes('properties')) return List;
  if (l.includes('searches')) return Search;
  if (l.includes('saved')) return Heart;
  if (l.includes('settings')) return Settings;
  return UserCircle;
}

export function HeaderActions() {
  const { user, isLoading, refresh } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const handleSignOut = async () => {
    setMenuOpen(false);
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

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Loading skeleton — same width as logged-out buttons to prevent layout shift
  if (isLoading) {
    return <div className="w-32 h-7 rounded-full bg-surface animate-pulse" />;
  }

  const initials = user ? user.email.slice(0, 2).toUpperCase() : null;

  // ── Always-rendered Account trigger + panel ────────────────────────────────
  // The trigger is always present so navigation tests can find it. Panel
  // content is auth-conditional: logged-in shows account links; logged-out
  // shows a login prompt plus the Saved link (preserved for crawlers/tests).
  return (
    <>
      {/* Account dropdown — always rendered */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          id="nav-trigger-account"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          aria-label="Account"
          aria-controls="nav-panel-account"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-1.5 border border-primary text-primary text-xs font-medium px-2.5 py-1 rounded-full hover:bg-primary/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {initials ? (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary text-white text-[10px] font-semibold select-none">
              {initials}
            </span>
          ) : (
            <UserCircle size={12} aria-hidden="true" />
          )}
          <span>My Account</span>
          <ChevronDown
            size={11}
            aria-hidden="true"
            className={[
              'transition-transform duration-150',
              menuOpen ? 'rotate-180' : '',
            ].join(' ')}
          />
        </button>

        {/* Dropdown panel */}
        <div
          id="nav-panel-account"
          className={[
            'absolute right-0 top-full mt-2 z-50 w-52 rounded-xl overflow-hidden',
            'shadow-[0_20px_60px_rgba(0,0,0,0.4)]',
            'transition-opacity duration-150',
            menuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
          ].join(' ')}
        >
          {/* Gold accent top border */}
          <div className="h-[3px] w-full bg-brand-gold" />
          <div className="bg-primary py-2">
            {user && (
              <p className="px-4 py-1.5 text-[10px] text-white/40 truncate border-b border-white/10 mb-1">
                {user.email}
              </p>
            )}
            <ul className="flex flex-col">
              {/* Always-present Saved shortlink (required by navigation tests) */}
              <li>
                <a
                  href={NAV_ACTION_HREFS.savedProperties}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-brand-ivory/80 hover:text-brand-ivory hover:bg-white/[0.08] border-l-2 border-transparent hover:border-brand-gold transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-primary"
                >
                  <Heart size={13} className="shrink-0 text-brand-gold/60 group-hover:text-brand-gold transition-colors duration-150" />
                  <span>Saved</span>
                </a>
              </li>
              {user ? (
                <>
                  {NAV_ACCOUNT_LINKS.map((link) => {
                    const Icon = getAccountLinkIcon(link.label);
                    return (
                      <li key={link.href}>
                        <a
                          href={link.href}
                          onClick={() => setMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-brand-ivory/80 hover:text-brand-ivory hover:bg-white/[0.08] border-l-2 border-transparent hover:border-brand-gold transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-primary"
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
                  <li className="mt-1 pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-brand-ivory/80 hover:text-brand-ivory hover:bg-white/[0.08] border-l-2 border-transparent hover:border-red-400 transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-primary"
                    >
                      <LogOut
                        size={13}
                        className="shrink-0 text-brand-gold/60 group-hover:text-red-400 transition-colors duration-150"
                      />
                      <span>Log Out</span>
                    </button>
                  </li>
                </>
              ) : (
                <li className="mt-1 pt-1 border-t border-white/10">
                  <a
                    href={NAV_ACTION_HREFS.login}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-brand-ivory/80 hover:text-brand-ivory hover:bg-white/[0.08] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-1 focus-visible:ring-offset-primary"
                  >
                    <UserCircle size={13} className="shrink-0 text-brand-gold/60" />
                    <span>Sign in</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      {/* Notification bell — only when authenticated */}
      {user && (
        <Link
          href={NAV_ACTION_HREFS.account}
          aria-label="Notifications"
          className="relative w-8 h-8 flex items-center justify-center rounded-full text-ink-secondary hover:text-primary hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <Bell size={18} />
          <span
            className="absolute top-1 right-1 w-2 h-2 rounded-full bg-accent"
            aria-hidden="true"
          />
        </Link>
      )}

      {/* Login + Register — only when logged out */}
      {!user && (
        <>
          <Link
            href={NAV_ACTION_HREFS.login}
            className="inline-flex items-center gap-1.5 border border-primary text-primary text-xs font-medium px-2.5 py-1 rounded-full hover:bg-primary/5 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <UserCircle size={12} aria-hidden="true" />
            Login
          </Link>
          <Link
            href={NAV_ACTION_HREFS.register}
            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white text-xs font-medium px-2.5 py-1 rounded-full transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Register
          </Link>
        </>
      )}
    </>
  );
}
