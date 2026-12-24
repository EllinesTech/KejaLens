import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import CareersPage from '../app/careers/page';

// Careers mounts Navbar/Footer, which read next/navigation hooks absent in jsdom.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/careers',
  useSearchParams: () => new URLSearchParams(),
}));

describe('CareersPage', () => {
  it('renders the hero and the leadership section', () => {
    render(<CareersPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: /build the future of kenyan property/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Meet the leadership' })).toBeInTheDocument();
  });

  it('renders the Why KejaLens section with the Nairobi office branding image', () => {
    render(<CareersPage />);
    expect(screen.getByText('Why KejaLens')).toBeInTheDocument();
    expect(screen.getByAltText('KejaLens branding at the Nairobi office')).toBeInTheDocument();
  });
});
