import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import HomePage from '../app/page';
// The hero search widget navigates client-side, so stub the App Router hook
// that is otherwise unavailable outside a mounted router context.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// The homepage tree mounts client components (Navbar, HeroSearchWidget) that call
// next/navigation hooks; jsdom has no app router, so stub the hooks for render.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

describe('HomePage', () => {
  it('renders the KejaLens brand name', () => {
    render(<HomePage />);
    expect(screen.getAllByAltText('KejaLens™').length).toBeGreaterThanOrEqual(1);
  });

  it('renders the search form', () => {
    render(<HomePage />);
    expect(screen.getByRole('button', { name: /search properties/i })).toBeInTheDocument();
  });

  it('renders the footer with Ellines Tech attribution', () => {
    render(<HomePage />);
    expect(screen.getByText(/Ellines Tech/i)).toBeInTheDocument();
  });

  it('renders the landing hero heading', () => {
    render(<HomePage />);
    expect(
      screen.getByRole('heading', { level: 1, name: /find a place that feels like yours/i }),
    ).toBeInTheDocument();
  });

  it('does not link to the image credits page', () => {
    render(<HomePage />);
    expect(screen.queryByRole('link', { name: /image credits/i })).not.toBeInTheDocument();
  });
  it('renders the four hero trust labels', () => {
    render(<HomePage />);
    for (const label of [
      'Verified Listings',
      'Transparent Pricing',
      'All 47 Counties',
      'Local Support',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
  it('renders the six popular-search pills with real filter hrefs', () => {
    render(<HomePage />);
    const hrefs = [
      '/explore?category=RENTAL&county=Nairobi&type=houses',
      '/explore?category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments',
      '/explore?category=LAND&county=Kiambu',
      '/explore?category=RENTAL&county=Nairobi&subArea=Karen&type=mansions',
      '/explore?category=RENTAL&county=Nyeri&type=houses',
      '/explore?category=SHORT_STAY&county=Mombasa&type=holiday-homes',
    ];
    for (const href of hrefs) {
      expect(document.querySelector(`a[href="${href}"]`)).not.toBeNull();
    }
  });
  it('renders every preserved homepage section heading', () => {
    render(<HomePage />);
    for (const name of [
      'Browse by Category',
      'Featured Properties',
      'Popular Locations',
      'Latest Listings',
      'Premium Developments',
      'How It Works',
      'Why KejaLens',
      'List Your Property',
      'Join as an Agent',
    ]) {
      expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    }
  });
  it('does not show placeholder disclaimer figures in the hero', () => {
    render(<HomePage />);
    expect(screen.queryByText(/10,000|Figures illustrative/)).not.toBeInTheDocument();
  });
});
