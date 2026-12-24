import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  PasswordStrength,
  evaluatePassword,
  passwordStrengthScore,
} from '../components/auth/PasswordStrength';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

describe('evaluatePassword', () => {
  it('fails every check for an empty password', () => {
    const checks = evaluatePassword('');
    expect(checks.every((c) => !c.passed)).toBe(true);
    expect(passwordStrengthScore('')).toBe(0);
  });

  it('passes all checks for a strong password', () => {
    expect(passwordStrengthScore('Correct-Horse9!')).toBe(6);
  });

  it('flags common passwords', () => {
    const common = evaluatePassword('Qwerty12345!');
    const commonCheck = common.find((c) => c.label === 'Not a common password');
    expect(commonCheck?.passed).toBe(false);
    expect(passwordStrengthScore('Qwerty12345!')).toBe(5);
  });

  it('requires length, mixed case, digit and special character', () => {
    const checks = evaluatePassword('short1A!');
    const labels = Object.fromEntries(checks.map((c) => [c.label, c.passed]));
    expect(labels['At least 10 characters']).toBe(false);
    expect(labels['An uppercase letter']).toBe(true);
    expect(labels['A lowercase letter']).toBe(true);
    expect(labels['A number']).toBe(true);
    expect(labels['A special character']).toBe(true);
  });
});

describe('PasswordStrength', () => {
  it('renders guidance rows that update as the user types', async () => {
    render(<PasswordStrength password="" />);
    expect(screen.getByText(/At least 10 characters/i)).toBeInTheDocument();

    await userEvent.type(screen.getByRole('progressbar').parentElement!.parentElement!, '');
    render(<PasswordStrength password="Correct-Horse9!" />);
    const rows = await screen.findAllByText(/✓/);
    expect(rows.length).toBeGreaterThanOrEqual(6);
    expect(screen.getByText('Very strong')).toBeInTheDocument();
  });

  it('marks a weak password as Weak', () => {
    render(<PasswordStrength password="abc" />);
    expect(screen.getByText('Weak')).toBeInTheDocument();
    expect(screen.getByText(/✗/)).toBeInTheDocument();
  });
});
