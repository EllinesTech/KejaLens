'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { Button, ButtonLink } from '../ui/Button';

const navLinks = [
  { label: 'Home', href: '/' },
  { label: 'Explore', href: '/explore' },
  { label: 'Rent', href: '/rent' },
  { label: 'Buy', href: '/buy' },
  { label: 'Land', href: '/land' },
  { label: 'Commercial', href: '/commercial' },
  { label: 'Developments', href: '/developments' },
];

export function Navbar() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href;

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-surface">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-20">
        {/* Logo */}
        <a href="/" className="shrink-0" aria-label="KejaLens home">
          <Image
            src="/brand/logo.png"
            alt="KejaLens™"
            width={240}
            height={80}
            priority
            className="h-16 w-auto object-contain"
          />
        </a>

        {/* Desktop nav links */}
        <ul className="hidden md:flex items-center gap-6">
          {navLinks.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                aria-current={isActive(link.href) ? 'page' : undefined}
                className={
                  isActive(link.href)
                    ? 'text-sm font-medium text-primary border-b-2 border-primary pb-1 transition-colors'
                    : 'text-sm font-medium text-ink-secondary hover:text-primary transition-colors'
                }
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center gap-3">
          <Button variant="ghost" size="sm">
            <a href="/post-property">Post Property</a>
          </Button>
          <ButtonLink href="/login" variant="secondary" size="sm">
            Log In
          </ButtonLink>
          <ButtonLink href="/register" variant="primary" size="sm">
            Sign Up
          </ButtonLink>
        </div>

        {/* Hamburger */}
        <button
          type="button"
          className="md:hidden p-2 rounded-lg text-ink-secondary hover:text-ink hover:bg-surface transition-colors"
          aria-label="Toggle navigation menu"
          onClick={() => setDrawerOpen((v) => !v)}
        >
          {drawerOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="md:hidden border-t border-surface bg-white px-4 py-4 flex flex-col gap-3">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={
                isActive(link.href)
                  ? 'text-sm font-medium text-primary border-b-2 border-primary pb-1 py-2 transition-colors'
                  : 'text-sm font-medium text-ink-secondary hover:text-primary py-2 transition-colors'
              }
              onClick={() => setDrawerOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <ButtonLink href="/post-property" variant="ghost" size="sm">
              Post Property
            </ButtonLink>
            <ButtonLink href="/login" variant="secondary" size="sm">
              Log In
            </ButtonLink>
            <ButtonLink href="/register" variant="primary" size="sm">
              Sign Up
            </ButtonLink>
          </div>
        </div>
      )}
    </header>
  );
}
