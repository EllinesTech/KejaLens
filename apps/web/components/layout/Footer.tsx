import React from 'react';
import Image from 'next/image';
import { Globe } from 'lucide-react';

const exploreLinks = [
  { label: 'Rent', href: '/properties?category=RENTAL' },
  { label: 'Buy', href: '/properties?category=SALE' },
  { label: 'Land', href: '/properties?category=LAND' },
  { label: 'Commercial', href: '/properties?category=COMMERCIAL' },
  { label: 'Short Stay', href: '/properties?category=SHORT_STAY' },
  { label: 'Developments', href: '/properties?category=DEVELOPMENT' },
];

const companyLinks = [
  { label: 'About', href: '/about' },
  { label: 'How it Works', href: '/how-it-works' },
  { label: 'Contact', href: '/contact' },
  { label: 'Careers', href: '/careers' },
];

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookie Policy', href: '/cookies' },
];

const socialLinks = [
  { label: 'Facebook', href: 'https://facebook.com/kejalens' },
  { label: 'Twitter / X', href: 'https://twitter.com/kejalens' },
  { label: 'Instagram', href: 'https://instagram.com/kejalens' },
  { label: 'LinkedIn', href: 'https://linkedin.com/company/ellines-tech' },
];

function FooterLinkList({ links }: { links: { label: string; href: string }[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {links.map((link) => (
        <li key={link.href}>
          <a
            href={link.href}
            className="text-sm text-white/70 hover:text-white transition-colors"
          >
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand column */}
          <div className="flex flex-col gap-4">
            <a href="/" aria-label="KejaLens home">
              <Image
                src="/brand/logo.png"
                alt="KejaLens™"
                width={2172}
                height={724}
                className="h-10 w-auto object-contain brightness-0 invert"
              />
            </a>
            <p className="text-sm text-white/60 leading-relaxed">
              Find. Rent. Buy. Invest. See Property Clearly.
            </p>
            <div className="flex flex-col gap-1 text-xs text-white/50">
              <a href="mailto:kejalens@ellines.co.ke" className="hover:text-white transition-colors">kejalens@ellines.co.ke</a>
              <a href="mailto:info@ellines.co.ke" className="hover:text-white transition-colors">info@ellines.co.ke</a>
              <a href="tel:+254748255466" className="hover:text-white transition-colors">+254 748 255 466</a>
            </div>
            <p className="text-xs text-white/40">
              Built by{' '}
              <a
                href="https://tech.ellines.co.ke"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-white transition-colors"
              >
                Ellines Tech
              </a>
              {' '}·{' '}
              <a
                href="https://ellines.co.ke"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-white transition-colors"
              >
                Ellines Group
              </a>
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">
              Explore
            </h3>
            <FooterLinkList links={exploreLinks} />
          </div>

          {/* Company */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">
              Company
            </h3>
            <FooterLinkList links={companyLinks} />
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">
              Legal
            </h3>
            <FooterLinkList links={legalLinks} />
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-white/40">
            &copy; {currentYear} KejaLens™. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            {socialLinks.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="text-white/40 hover:text-white transition-colors"
              >
                <Globe size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
