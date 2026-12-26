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

  it('submits an unfiltered /explore route once the location field is emptied', () => {
    render(<HeroSearchWidget />);
    const location = screen.getByLabelText('Location');
    fireEvent.change(location, { target: { value: 'nyer' } });
    fireEvent.change(location, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));

    expect(router.push).toHaveBeenCalledWith('/explore');
  });

  it('labels the price select rent-aware on the Short Stay tab', () => {
    render(<HeroSearchWidget />);
    expect(screen.getByLabelText('Price range')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /short stay/i }));
    expect(screen.getByLabelText('Rent range')).toBeInTheDocument();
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

  it('offers a use-my-location control that reports when geolocation is unavailable', () => {
    render(<HeroSearchWidget />);
    const useLocation = screen.getByRole('button', { name: /use my current location/i });
    expect(useLocation).toBeInTheDocument();
    fireEvent.click(useLocation);
    expect(
      screen.getByText('Location access is not available — please type your area.'),
    ).toBeInTheDocument();
  });

  it('routes the selected price range through /explore as min/max params', () => {
    render(<HeroSearchWidget />);
    fireEvent.click(screen.getByRole('tab', { name: /^land$/i }));
    fireEvent.change(screen.getByLabelText('Price range'), {
      target: { value: '500000-1000000' },
    });
    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));

    expect(router.push).toHaveBeenCalledWith(
      '/explore?category=LAND&minPrice=500000&maxPrice=1000000',
    );
  });

  it('routes a bare All Properties submit to /explore without params', () => {
    render(<HeroSearchWidget />);
    fireEvent.click(screen.getByRole('button', { name: /search properties/i }));
    expect(router.push).toHaveBeenCalledWith('/explore');
  });

  it('stacks the fields vertically on mobile while keeping comfortable touch targets', () => {
    const { container } = render(<HeroSearchWidget />);

    const form = container.querySelector('form');
    expect(form).not.toBeNull();

    // The field row stacks on mobile and only widens from xl.
    const location = screen.getByLabelText('Location');
    const fieldRow = location.closest('div')?.parentElement?.parentElement?.parentElement;
    expect(fieldRow?.className).toContain('flex flex-col');
    expect(fieldRow?.className).toContain('xl:flex-row');

    // Tabs stay horizontally scrollable, never clipped, and no fixed
    // pixel width anywhere in the widget can overflow a 360px viewport.
    const tablist = screen.getByRole('tablist');
    expect(tablist.className).toContain('overflow-x-auto');
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.className).toContain('shrink-0');
      expect(tab.className).toContain('whitespace-nowrap');
    }
    for (const element of container.querySelectorAll<HTMLElement>('[class]')) {
      const classes = element.getAttribute('class') ?? '';
      for (const token of classes.split(/\s+/)) {
        expect(token).not.toMatch(/^w-\[\d+px\]$/);
      }
    }
  });
});
