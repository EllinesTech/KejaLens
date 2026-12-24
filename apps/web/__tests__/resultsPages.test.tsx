import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ExplorePage from '../app/explore/page';
import RentPage from '../app/rent/page';
import BuyPage from '../app/buy/page';
import LandPage from '../app/land/page';
import CommercialPage from '../app/commercial/page';
import ShortStayPage from '../app/short-stay/page';
import DevelopmentsPage from '../app/developments/page';
import { filterListings } from '../lib/filter';
import { getCanonicalListings } from '../lib/listings';

// Results pages drive filter changes through router.replace; jsdom has no app
// router, and each page reads its filters from useSearchParams.
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
const nav = vi.hoisted(() => ({ path: '/explore', params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: router.push, replace: router.replace, back: vi.fn() }),
  usePathname: () => nav.path,
  useSearchParams: () => nav.params,
}));

const listings = getCanonicalListings();

function cardCount(): number {
  return document.querySelectorAll('a[href^="/properties/"]').length;
}

function setSearch(query: string): void {
  nav.params = new URLSearchParams(query);
}

const routes = [
  {
    name: 'explore',
    Page: ExplorePage,
    path: '/explore',
    category: '',
    heading: 'Explore Properties',
  },
  { name: 'rent', Page: RentPage, path: '/rent', category: 'RENTAL', heading: 'Houses for Rent' },
  { name: 'buy', Page: BuyPage, path: '/buy', category: 'SALE', heading: 'Properties for Sale' },
  { name: 'land', Page: LandPage, path: '/land', category: 'LAND', heading: 'Land for Sale' },
  {
    name: 'commercial',
    Page: CommercialPage,
    path: '/commercial',
    category: 'COMMERCIAL',
    heading: 'Commercial Properties',
  },
  {
    name: 'short-stay',
    Page: ShortStayPage,
    path: '/short-stay',
    category: 'SHORT_STAY',
    heading: 'Short Stay',
  },
  {
    name: 'developments',
    Page: DevelopmentsPage,
    path: '/developments',
    category: 'DEVELOPMENT',
    heading: 'New Developments',
  },
] as const;

describe('results pages', () => {
  it.each(routes)(
    '$name defaults to its own category and lists its canonical listings',
    ({ Page, category, heading }) => {
      setSearch('');
      render(<Page />);
      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();

      const expected = filterListings(listings, { selectedCategory: category });
      expect(expected.length).toBeGreaterThan(0);
      expect(cardCount()).toBe(expected.length);
    },
  );

  it('explore with no filters lists every canonical listing', () => {
    setSearch('');
    render(<ExplorePage />);
    expect(cardCount()).toBe(listings.length);
  });

  it('explore applies category, county, sub-area, type and price params from the URL', () => {
    setSearch(
      'category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments&minPrice=50000&maxPrice=200000',
    );
    render(<ExplorePage />);

    const expected = filterListings(listings, {
      selectedCategory: 'RENTAL',
      selectedCounty: 'Nairobi',
      selectedSubArea: 'Westlands',
      selectedPropertyType: 'apartments',
      minPrice: '50000',
      maxPrice: '200000',
    });
    expect(expected.length).toBeGreaterThan(0);
    expect(cardCount()).toBe(expected.length);
    expect(screen.getByText('3-Bedroom Apartment in Westlands')).toBeInTheDocument();
  });

  it('rent applies the type param and surfaces the Nyeri house', () => {
    setSearch('county=Nyeri&type=houses');
    render(<RentPage />);
    expect(cardCount()).toBe(
      filterListings(listings, {
        selectedCategory: 'RENTAL',
        selectedCounty: 'Nyeri',
        selectedPropertyType: 'houses',
      }).length,
    );
    expect(screen.getByText('3-Bedroom House, Nyeri Town')).toBeInTheDocument();
  });

  it('a free-typed location carried as q filters nothing and still renders results', () => {
    setSearch('q=nowhere-to-be-found');
    render(<ExplorePage />);
    expect(cardCount()).toBe(listings.length);
  });

  it('shows the empty state with a Clear filters control when nothing matches', () => {
    setSearch('category=LAND&county=Nyeri');
    nav.path = '/land';
    render(<LandPage />);

    expect(
      filterListings(listings, { selectedCategory: 'LAND', selectedCounty: 'Nyeri' }),
    ).toHaveLength(0);
    expect(cardCount()).toBe(0);
    expect(screen.getByText('No properties match your filters.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(router.replace).toHaveBeenCalledWith('/land');
    nav.path = '/explore';
  });

  it('every popular-search pill resolves to at least one canonical listing', () => {
    const pillQueries = [
      'category=RENTAL&county=Nairobi&type=houses',
      'category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments',
      'category=LAND&county=Kiambu',
      'category=RENTAL&county=Nairobi&subArea=Karen&type=mansions',
      'category=RENTAL&county=Nyeri&type=houses',
      'category=SHORT_STAY&county=Mombasa&type=holiday-homes',
    ];
    for (const query of pillQueries) {
      const filters: Record<string, string> = {};
      for (const [key, value] of new URLSearchParams(query)) filters[key] = value;
      const matches = filterListings(listings, {
        selectedCategory: filters.category,
        selectedCounty: filters.county,
        selectedSubArea: filters.subArea,
        selectedPropertyType: filters.type,
      });
      expect(matches.length, query).toBeGreaterThan(0);
    }
  });
});
