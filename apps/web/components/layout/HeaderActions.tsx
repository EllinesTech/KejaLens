'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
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
 * Logged-out: Login (icon + label) + Sign Up (solid emerald pill)
 * Logged-in:  account avatar/menu (replaces Login and Sign Up entirely)
 *
 * This is a client component so it can read auth state.
 * The surrounding Navbar shell stays a server component.
 */

function getAccountLinkIcon(label: string): React.ComponentType<{ size?: number; className?: string }> {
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

  // Close on outside click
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

  // While auth is resolving, render a placeholder the same width as the
  // logged-out buttons so the layout doesn't shift.
  if (isLoading) {
    return <div className="w-32 h-8 rounded-full bg-surface animate-pulse" />;
  }

  if (user) {
    // Logged-in: account dropdown
    const initials = user.email.slice(0, 2).toUpperCase();
    return (
      <div ref={menuRef} className="relative">
        <button
          type="button"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          aria-label="Account menu"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium text-ink-secondary hover:text-primary hover:bg-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-primary text-white text-xs font-semibold select-none">
            {initials}
          </span>
          <ChevronDown
            size={12}
            aria-hidden="true"
            className={['transition-transform duration-150', menuOpen ? 'rotate-180' : ''].join(' ')}
          />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-2 z-50 w-52 rounded-xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.4)]">
            <div className="h-[3px] w-full bg-[#c4913a]" />
            <div className="bg-[#111827] py-2">
              <ul className="flex flex-col">
                {NAV_ACCOUNT_LINKS.map((link) => {
                  const Icon = getAccountLinkIcon(link.label);
                  return (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-white/75 hover:text-white hover:bg-white/[0.06] border-l-2 border-transparent hover:border-[#c4913a] transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]"
                      >
                        <Icon size={13} className="shrink-0 text-[#c4913a]/60 group-hover:text-[#c4913a] transition-colors duration-150" />
                        <span>{link.label}</span>
                      </a>
                    </li>
                  );
                })}
                <li className="mt-1 pt-1 border-t border-white/10">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-white/75 hover:text-white hover:bg-white/[0.06] border-l-2 border-transparent hover:border-red-400 transition-all duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c4913a] focus-visible:ring-offset-1 focus-visible:ring-offset-[#111827]"
                  >
                    <LogOut size={13} className="shrink-0 text-[#c4913a]/60 group-hover:text-red-400 transition-colors duration-150" />
                    <span>Log Out</span>
                  </button>
                </li>
              </ul>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Logged-out: Login + Sign Up
  return (
    <div className="flex items-center gap-2">
      <Link
        href={NAV_ACTION_HREFS.login}
        className="inline-flex items-center gap-1.5 border border-emerald-600 text-emerald-700 text-sm font-medium px-3 py-1.5 rounded-full hover:bg-emerald-50 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        <UserCircle size={14} aria-hidden="true" />
        Login
      </Link>
      <Link
        href={NAV_ACTION_HREFS.register}
        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium px-3 py-1.5 rounded-full transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
      >
        Sign Up
      </Link>
    </div>
  );
}
