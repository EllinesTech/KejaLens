import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import HomePage from '../app/page';

describe('HomePage', () => {
  it('renders the KejaLens brand name', () => {
    render(<HomePage />);
    expect(screen.getByRole('link', { name: /KejaLens home/i })).toBeInTheDocument();
  });

  it('renders the search form', () => {
    render(<HomePage />);
    expect(screen.getByRole('button', { name: /search properties/i })).toBeInTheDocument();
  });

  it('renders the footer with Ellines Tech attribution', () => {
    render(<HomePage />);
    expect(screen.getByText(/Ellines Tech/i)).toBeInTheDocument();
  });
});
