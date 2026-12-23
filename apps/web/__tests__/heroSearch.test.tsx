import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { HeroSearchWidget } from '../components/property/HeroSearchWidget';

// The widget drives navigation through router.push; jsdom has no app router.
const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: router.push,
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

describe('HeroSearchWidget', () => {
  it('renders all seven category tabs', () => {
    render(<HeroSearchWidget />);
    for (const label of [
      'All Properties',
      'For Rent',
      'For Sale',
      'Land',
      'Commercial',
      'Short Stay',
      'Developments',
    ]) {
      expect(screen.getByRole('tab', { name: new RegExp(label, 'i') })).toBeInTheDocument();
    }
  });

  it('submits rent + Westlands + apartments through /explore with filter params', () => {
    render(<HeroSearchWidget />);

    fireEvent.click(screen.getByRole('tab', { name: /for rent/i }));

    const location = screen.getByLabelText('Location');
    fireEvent.change(location, { target: { value: 'west' } });
    fireEvent.click(screen.getByRole('button', { name: 'Westlands, Nairobi' }));

    fireEvent.change(screen.getByLabelText('Property type'), {
      target: { value: 'apartments' },
    });

    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));

    expect(router.push).toHaveBeenCalledWith(
      '/explore?category=RENTAL&county=Nairobi&subArea=Westlands&type=apartments',
    );
  });

  it('clears the panel on reset', () => {
    render(<HeroSearchWidget />);
    const location = screen.getByLabelText('Location');
    fireEvent.change(location, { target: { value: 'nyer' } });
    fireEvent.click(screen.getByRole('button', { name: 'Nyeri' }));
    fireEvent.click(screen.getByRole('button', { name: /reset/i }));

    expect(screen.getByLabelText('Location')).toHaveValue('');
    expect(screen.getByLabelText('Property type')).toHaveValue('');
    expect(screen.getByLabelText('Min price (KES)')).toHaveValue(null);
  });

  it('shows rent-aware price labels on the Short Stay tab', () => {
    render(<HeroSearchWidget />);
    fireEvent.click(screen.getByRole('tab', { name: /short stay/i }));
    expect(screen.getByLabelText('Min rent (KES/month)')).toBeInTheDocument();
    expect(screen.getByLabelText('Max rent')).toBeInTheDocument();
  });
});
