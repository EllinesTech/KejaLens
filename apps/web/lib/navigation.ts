/**
 * Typed navigation data shared by the desktop mega-menu, the mobile drawer,
 * tests and pages. Keeping this structure plain and side-effect free means any
 * server or client component can import it without hydration concerns.
 *
 * Link-target strategy (Requirement 1.10): dedicated sub-category routes do not
 * exist yet, so every sub-category link points at an existing category route
 * with a type query parameter the category pages read and surface in their
 * hero. Category pages live at /rent, /buy, /short-stay, /commercial, /land,
 * /developments and /explore.
 */

export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

export interface NavLinkGroup {
  readonly heading: string;
  readonly links: readonly NavLinkItem[];
}

export interface NavSection {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly panelHeading: string;
  readonly panelSubheading?: string;
  /** Path to a featured image shown in the left panel of the mega-menu */
  readonly featuredImage?: string;
  readonly featuredImageAlt?: string;
  readonly groups: readonly NavLinkGroup[];
  readonly footerLink?: NavLinkItem;
}

const subLink = (label: string, base: string, type: string): NavLinkItem => ({
  label,
  href: base + '?type=' + type,
});

export const NAV_HOME: NavLinkItem = { label: 'Home', href: '/' };

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    id: 'rent',
    label: 'Rent',
    href: '/rent',
    panelHeading: 'Rentals across Kenya',
    panelSubheading: 'Find your next home',
    featuredImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400&q=80',
    featuredImageAlt: 'Bright open-plan rental apartment interior in Nairobi',
    groups: [
      {
        heading: 'Apartments & Studios',
        links: [
          subLink('Bedsitters', '/rent', 'bedsitter'),
          subLink('Studios', '/rent', 'studio'),
          subLink('Apartments', '/rent', 'apartment'),
          subLink('Flats', '/rent', 'flat'),
          subLink('Serviced Apartments', '/rent', 'serviced-apartment'),
        ],
      },
      {
        heading: 'Houses & Villas',
        links: [
          subLink('Bungalows', '/rent', 'bungalow'),
          subLink('Maisonettes', '/rent', 'maisonette'),
          subLink('Townhouses', '/rent', 'townhouse'),
          subLink('Standalone Houses', '/rent', 'standalone-house'),
          subLink('Mansions', '/rent', 'mansion'),
          subLink('Villas', '/rent', 'villa'),
        ],
      },
      {
        heading: 'Shared Living',
        links: [
          subLink('Shared Accommodation', '/rent', 'shared'),
          subLink('Student Accommodation', '/rent', 'student'),
        ],
      },
    ],
    footerLink: { label: 'All Rentals', href: '/rent' },
  },
  {
    id: 'buy',
    label: 'Buy',
    href: '/buy',
    panelHeading: 'Homes for sale across Kenya',
    panelSubheading: 'Own your dream property',
    featuredImage: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=400&q=80',
    featuredImageAlt: 'Modern Kenyan family home exterior for sale',
    groups: [
      {
        heading: 'Houses & Apartments',
        links: [
          subLink('Apartments', '/buy', 'apartment'),
          subLink('Bedsitters and Studios', '/buy', 'bedsitter-studio'),
          subLink('Bungalows', '/buy', 'bungalow'),
          subLink('Maisonettes', '/buy', 'maisonette'),
          subLink('Townhouses', '/buy', 'townhouse'),
          subLink('Standalone Houses', '/buy', 'standalone-house'),
          subLink('Mansions', '/buy', 'mansion'),
          subLink('Villas', '/buy', 'villa'),
        ],
      },
      {
        heading: 'Buying Paths',
        links: [
          subLink('Gated Communities', '/buy', 'gated-community'),
          subLink('Luxury Homes', '/buy', 'luxury'),
          subLink('New Homes', '/buy', 'new-home'),
          subLink('Off-plan Properties', '/buy', 'off-plan'),
        ],
      },
    ],
    footerLink: { label: 'All Homes for Sale', href: '/buy' },
  },
  {
    id: 'short-stay',
    label: 'Short Stay',
    href: '/short-stay',
    panelHeading: 'Flexible stays across Kenya',
    panelSubheading: 'Nights, weekends or months',
    featuredImage: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?w=400&q=80',
    featuredImageAlt: 'Bright furnished short-stay apartment interior',
    groups: [
      {
        heading: 'Stay Types',
        links: [
          subLink('Holiday Homes', '/short-stay', 'holiday-home'),
          subLink('Furnished Apartments', '/short-stay', 'furnished-apartment'),
          subLink('Serviced Apartments', '/short-stay', 'serviced-apartment'),
          subLink('Villas', '/short-stay', 'villa'),
          subLink('Cottages', '/short-stay', 'cottage'),
          subLink('Lodges', '/short-stay', 'lodge'),
        ],
      },
      {
        heading: 'Stay Lengths',
        links: [
          subLink('Weekend Stays', '/short-stay', 'weekend'),
          subLink('Monthly Stays', '/short-stay', 'monthly'),
        ],
      },
    ],
    footerLink: { label: 'All Short Stays', href: '/short-stay' },
  },
  {
    id: 'commercial',
    label: 'Commercial',
    href: '/commercial',
    panelHeading: 'Commercial property across Kenya',
    panelSubheading: 'Offices, retail and industrial',
    featuredImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=400&q=80',
    featuredImageAlt: 'Contemporary commercial office building facade',
    groups: [
      {
        heading: 'Offices & Retail',
        links: [
          subLink('Offices', '/commercial', 'office'),
          subLink('Shops', '/commercial', 'shop'),
          subLink('Retail Spaces', '/commercial', 'retail'),
        ],
      },
      {
        heading: 'Industrial & Bulk',
        links: [
          subLink('Warehouses', '/commercial', 'warehouse'),
          subLink('Godowns', '/commercial', 'godown'),
          subLink('Industrial Properties', '/commercial', 'industrial'),
        ],
      },
      {
        heading: 'Investment Assets',
        links: [
          subLink('Hotels and Hospitality', '/commercial', 'hotel'),
          subLink('Commercial Buildings', '/commercial', 'building'),
          // Cross-category link: commercial land is filtered by the Land
          // category's option list ('commercial-land' lives in LAND_OPTIONS),
          // so it must target /land even from the Commercial panel.
          subLink('Commercial Land', '/land', 'commercial-land'),
        ],
      },
    ],
    footerLink: { label: 'All Commercial Properties', href: '/commercial' },
  },
  {
    id: 'land',
    label: 'Land',
    href: '/land',
    panelHeading: 'Land for sale across Kenya',
    panelSubheading: 'Plots, farms and development parcels',
    featuredImage: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=400&q=80',
    featuredImageAlt: 'Open green land parcel at sunrise in Kenya',
    groups: [
      {
        heading: 'Plots & Parcels',
        links: [
          subLink('Residential Plots', '/land', 'residential-plot'),
          subLink('Agricultural Land', '/land', 'agricultural'),
          subLink('Commercial Land', '/land', 'commercial-land'),
          subLink('Development Land', '/land', 'development'),
          subLink('Mixed-use Land', '/land', 'mixed-use'),
        ],
      },
    ],
    footerLink: { label: 'All Land for Sale', href: '/land' },
  },
  {
    id: 'developments',
    label: 'Developments',
    href: '/developments',
    panelHeading: 'New builds and off-plan projects',
    panelSubheading: 'Buy directly from developers',
    featuredImage: 'https://images.unsplash.com/photo-1486325212027-8081e485255e?w=400&q=80',
    featuredImageAlt: 'New residential development under construction in Kenya',
    groups: [
      {
        heading: 'Projects',
        links: [
          subLink('New Developments', '/developments', 'new'),
          subLink('Off-plan Projects', '/developments', 'off-plan'),
          subLink('Apartments', '/developments', 'apartment'),
          subLink('Gated Communities', '/developments', 'gated-community'),
          subLink('Housing Estates', '/developments', 'estate'),
          subLink('Developer Portfolios', '/developments', 'portfolio'),
        ],
      },
    ],
    footerLink: { label: 'All Developments', href: '/developments' },
  },
  {
    id: 'explore',
    label: 'Explore',
    href: '/explore',
    panelHeading: 'Discover property in Kenya',
    panelSubheading: 'Guides, locations and insights',
    featuredImage: '/images/hero/nairobi-skyline.jpg',
    featuredImageAlt: 'Nairobi skyline at dusk',
    groups: [
      {
        heading: 'Discover Kenya',
        links: [
          { label: 'Counties', href: '/explore' },
          { label: 'Towns and Neighbourhoods', href: '/explore' },
          { label: 'Mombasa Properties', href: '/explore' },
          { label: 'Nakuru Properties', href: '/explore' },
        ],
      },
      {
        heading: 'Learn & Decide',
        links: [
          { label: 'Property Guides', href: '/explore' },
          { label: 'Market Insights', href: '/explore' },
          { label: 'Investment Guides', href: '/explore' },
          { label: 'Help Centre', href: '/explore' },
        ],
      },
    ],
    footerLink: { label: 'Explore Kenya', href: '/explore' },
  },
];

/**
 * Header action-area destinations. Saved Properties lives under the Account
 * dropdown and points at /account/saved, which exists as a route and bounces
 * unauthenticated visitors to /login?next=/account/saved. Post-property also
 * redirects through /login if no session.
 */
export const NAV_ACTION_HREFS = {
  postProperty: '/post-property',
  savedProperties: '/account/saved',
  account: '/account',
  login: '/login',
  register: '/register',
} as const;

/**
 * Links rendered inside the Account dropdown (desktop mega-menu panel and the
 * mobile Account disclosure). Every href must resolve to a real route module
 * because collectNavLinks feeds the route-resolution test.
 */
export const NAV_ACCOUNT_LINKS: readonly NavLinkItem[] = [
  { label: 'My Dashboard', href: '/account' },
  { label: 'My Properties', href: '/account/listings' },
  { label: 'Saved Properties', href: '/account/saved' },
  { label: 'Saved Searches', href: '/account/searches' },
  { label: 'Account Settings', href: '/account/profile' },
];

const capitalizeWord = (word: string) =>
  word === 'and' ? 'and' : word.charAt(0).toUpperCase() + word.slice(1);

/**
 * Humanizes a type query parameter slug (e.g. 'standalone-house' becomes
 * 'Standalone House', 'off-plan' becomes 'Off-plan'). Returns an empty string
 * for absent/empty values so callers can render untouched copy when no
 * sub-category is selected.
 */
export function formatSubCategoryLabel(typeParam: string | null | undefined): string {
  if (!typeParam) return '';
  const words = typeParam
    .split('-')
    .filter(Boolean);
  let label = '';
  words.forEach((word, index) => {
    if (index === 0) {
      label += capitalizeWord(word);
      return;
    }
    const joinsWithHyphen = words[index - 1] === 'off' || words[index - 1] === 'mixed';
    label += joinsWithHyphen ? '-' + word : ' ' + capitalizeWord(word);
  });
  return label;
}

/** Every href surfaced by the header navigation, including action links. */
export function collectNavLinks(): readonly NavLinkItem[] {
  const links: NavLinkItem[] = [NAV_HOME];
  for (const section of NAV_SECTIONS) {
    links.push({ label: section.label, href: section.href });
    for (const group of section.groups) links.push(...group.links);
    if (section.footerLink) links.push(section.footerLink);
  }
  for (const href of Object.values(NAV_ACTION_HREFS)) {
    links.push({ label: href, href });
  }
  links.push(...NAV_ACCOUNT_LINKS);
  return links;
}

/** Strips query string and hash, leaving the routable pathname of a href. */
export function hrefPathname(href: string): string {
  return href.split('?')[0].split('#')[0] || '/';
}
