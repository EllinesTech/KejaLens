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
});
