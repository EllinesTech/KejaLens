import React from 'react';
import Image from 'next/image';
import { Globe } from 'lucide-react';
import { COMPANY_INFO } from '../../lib/company-info';

const exploreLinks = [
  { label: 'Rent', href: '/rent' },
  { label: 'Buy', href: '/buy' },
  { label: 'Land', href: '/land' },
  { label: 'Commercial', href: '/commercial' },
  { label: 'Short Stay', href: '/short-stay' },
  { label: 'Developments', href: '/developments' },
];

const companyLinks = [
  { label: 'About', href: '/about' },
  { label: 'How it Works', href: '/how-it-works' },
  { label: 'Safety', href: '/safety' },
  { label: 'Contact', href: '/contact' },
  { label: 'Careers', href: '/careers' },
];

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Cookie Policy', href: '/cookie-policy' },
  { label: 'Cookie Preferences', href: '#cookie-preferences' },
  { label: 'Image Credits', href: '/image-credits' },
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
    <footer className="bg-gradient-to-b from-night to-night-deep text-white">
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
              <a
                href={`mailto:${COMPANY_INFO.emails.support}`}
                className="hover:text-white transition-colors"
              >
                {COMPANY_INFO.emails.support}
              </a>
              <a
                href={`mailto:${COMPANY_INFO.emails.info}`}
                className="hover:text-white transition-colors"
              >
                {COMPANY_INFO.emails.info}
              </a>
              <a
                href={`tel:${COMPANY_INFO.phones[0]}`}
                className="hover:text-white transition-colors"
              >
                {COMPANY_INFO.phones[0]}
              </a>
            </div>
            <p className="text-xs text-white/40">
              Built by{' '}
              <a
                href="https://tech.ellines.co.ke"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white/60 hover:text-white transition-colors"
              >
                {COMPANY_INFO.attribution}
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
            &copy; {currentYear} {COMPANY_INFO.tradingName}. All rights reserved.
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
