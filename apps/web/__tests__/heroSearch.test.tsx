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

  it('switching tabs swaps the property-type options and clears the selection', () => {
    render(<HeroSearchWidget />);

    // All Properties shows the union list: a SALE-only and a SHORT_STAY-only label.
    expect(screen.getByRole('option', { name: 'Maisonettes' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Holiday homes' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /^land$/i }));
    expect(screen.getByRole('option', { name: 'Residential land' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Maisonettes' })).not.toBeInTheDocument();

    // Any prior selection is no longer valid for the new tab's option list.
    fireEvent.change(screen.getByLabelText('Property type'), {
      target: { value: 'residential-land' },
    });
    fireEvent.click(screen.getByRole('tab', { name: /for rent/i }));
    expect(screen.getByLabelText('Property type')).toHaveValue('');
    expect(screen.getByRole('option', { name: 'Bedsitters' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Residential land' })).not.toBeInTheDocument();
  });

  it('filters autocomplete suggestions as the user types and caps the list at 8', () => {
    render(<HeroSearchWidget />);
    const location = screen.getByLabelText('Location');

    // A one-letter query matches far more than 8 counties/areas; the cap must hold.
    fireEvent.change(location, { target: { value: 'a' } });
    const capped = screen.getAllByRole('listitem');
    expect(capped.length).toBe(8);
    for (const item of capped) {
      expect(item.textContent).toMatch(/a/i);
    }

    // Refining the typed text narrows the list to matching entries only.
    fireEvent.change(location, { target: { value: 'nyer' } });
    const buttons = screen.getAllByRole('button').filter((b) => b.textContent?.includes(', '));
    for (const button of buttons) {
      expect(button.textContent).toMatch(/nyer/i);
    }
    expect(screen.getByRole('button', { name: 'Nyeri' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mombasa' })).not.toBeInTheDocument();
  });

  it('clears the location field with the inline clear control', () => {
    render(<HeroSearchWidget />);
    const location = screen.getByLabelText('Location');
    fireEvent.change(location, { target: { value: 'west' } });
    expect(location).toHaveValue('west');
    fireEvent.click(screen.getByRole('button', { name: 'Clear location' }));
    expect(location).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Westlands, Nairobi' })).not.toBeInTheDocument();
  });

  it('routes price-range inputs through /explore as min/max params', () => {
    render(<HeroSearchWidget />);
    fireEvent.click(screen.getByRole('tab', { name: /^land$/i }));
    fireEvent.change(screen.getByLabelText('Min price (KES)'), { target: { value: '500000' } });
    fireEvent.change(screen.getByLabelText('Max price'), { target: { value: '8000000' } });
    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));

    expect(router.push).toHaveBeenCalledWith(
      '/explore?category=LAND&minPrice=500000&maxPrice=8000000',
    );
  });

  it('routes a bare All Properties submit to /explore without params', () => {
    render(<HeroSearchWidget />);
    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));
    expect(router.push).toHaveBeenCalledWith('/explore');
  });

  it('stacks the form vertically on mobile while keeping comfortable touch targets', () => {
    const { container } = render(<HeroSearchWidget />);

    const form = container.querySelector('form');
    expect(form).not.toBeNull();
    expect(form?.className).toContain('flex flex-col');

    // The price row and the action row stack on mobile and only widen from sm.
    const minPrice = screen.getByLabelText('Min price (KES)');
    const priceRow = minPrice.closest('div')?.parentElement;
    expect(priceRow?.className).toContain('flex-col');
    expect(priceRow?.className).toContain('sm:flex-row');

    const submit = screen.getByRole('button', { name: /search properties/i });
    const actionRow = submit.closest('div');
    expect(actionRow?.className).toContain('flex-col');
    expect(actionRow?.className).toContain('sm:flex-row');

    // Tabs stay horizontally scrollable, tall enough to touch, and no fixed
    // pixel width anywhere in the widget can overflow a 360px viewport.
    const tablist = screen.getByRole('tablist');
    expect(tablist.className).toContain('overflow-x-auto');
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.className).toContain('min-h-[44px]');
      expect(tab.className).toContain('shrink-0');
    }
    for (const element of container.querySelectorAll<HTMLElement>('[class]')) {
      const classes = element.getAttribute('class') ?? '';
      for (const token of classes.split(/\s+/)) {
        expect(token).not.toMatch(/^w-\[\d+px\]$/);
      }
    }
  });
});
