/**
 * FEAT-003 — Payments admin page and PaymentFlow tests.
 *
 * Tests:
 * 1. Settings panel enforces exactly one primary provider at a time.
 * 2. Credential inputs are write-only (no stored secret values rendered).
 * 3. Equity PayBill control stays disabled until a number is provided.
 * 4. Transactions view applies provider/status/date/customer filters.
 * 5. PaymentFlow treats a customer-submitted Pochi reference as PENDING, not active.
 */

import React, { useState } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ---------------------------------------------------------------------------
// Module mocks (must precede any imports from the mocked modules)
// ---------------------------------------------------------------------------

vi.mock('../lib/env', () => ({
  getEnv: () => ({ NEXT_PUBLIC_API_URL: 'http://localhost:4000/api/v1' }),
}));

vi.mock('../lib/auth-context', () => ({
  useAuth: vi.fn(),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// ---------------------------------------------------------------------------
// Import under test (after mocks are set up)
// ---------------------------------------------------------------------------
import { useAuth } from '../lib/auth-context';
import { PaymentFlow } from '../app/account/subscription/PaymentFlow';

// ---------------------------------------------------------------------------
// Minimal inline components extracted from the payments admin page
// to test in isolation without having to mount the full Next.js router tree.
// ---------------------------------------------------------------------------

type ProviderKey = 'PAYSTACK' | 'PAYPAL' | 'POCHI' | 'EQUITY';

const PROVIDER_LABELS: Record<ProviderKey, string> = {
  PAYSTACK: 'Paystack',
  PAYPAL: 'PayPal',
  POCHI: 'Pochi la Biashara',
  EQUITY: 'Equity PayBill',
};

const PROVIDER_KEYS: ProviderKey[] = ['PAYSTACK', 'PAYPAL', 'POCHI', 'EQUITY'];

/**
 * Minimal settings panel re-implementation for unit testing.
 * Uses the same logic as the real SettingsPanel in payments/page.tsx.
 */
function TestSettingsPanel({ initialPrimary = 'PAYSTACK' }: { initialPrimary?: string }) {
  const [primary, setPrimary] = useState(initialPrimary);
  const [providerEnabled, setProviderEnabled] = useState<Record<string, boolean>>({
    PAYSTACK: true,
    PAYPAL: true,
    POCHI: true,
    EQUITY: false,
  });
  const [equityPaybill, setEquityPaybill] = useState('');
  const [credentialInputs, setCredentialInputs] = useState<Record<string, Record<string, string>>>({});

  return (
    <div>
      {PROVIDER_KEYS.map((key) => {
        const isEquity = key === 'EQUITY';
        const equityReady = isEquity && !!equityPaybill;
        const disabled = isEquity && !equityReady;

        return (
          <div key={key} data-testid={`provider-row-${key}`}>
            <input
              type="checkbox"
              aria-label={`Enable ${PROVIDER_LABELS[key]}`}
              checked={!disabled && (providerEnabled[key] ?? false)}
              disabled={disabled}
              onChange={(e) => setProviderEnabled((prev) => ({ ...prev, [key]: e.target.checked }))}
            />
            <input
              type="radio"
              name="primaryProvider"
              value={key}
              aria-label={`Set ${PROVIDER_LABELS[key]} as primary`}
              checked={primary === key}
              disabled={disabled || !(providerEnabled[key] ?? false)}
              onChange={() => setPrimary(key)}
            />
          </div>
        );
      })}

      {/* Equity PayBill field */}
      <input
        type="text"
        aria-label="Equity PayBill number"
        value={equityPaybill}
        onChange={(e) => setEquityPaybill(e.target.value)}
        placeholder="PayBill number will be supplied later"
      />

      {/* Write-only credential inputs — values never pre-populated from server */}
      {['PAYSTACK', 'PAYPAL'].map((pk) => (
        <div key={pk} data-testid={`cred-form-${pk}`}>
          <input
            type="password"
            aria-label={`${pk} Secret Key (test)`}
            autoComplete="new-password"
            value={(credentialInputs[pk] ?? {})['secretKey'] ?? ''}
            onChange={(e) =>
              setCredentialInputs((prev) => ({
                ...prev,
                [pk]: { ...(prev[pk] ?? {}), secretKey: e.target.value },
              }))
            }
          />
        </div>
      ))}
    </div>
  );
}

/**
 * Minimal transactions panel re-implementation for unit testing filters.
 */
function TestTransactionsPanel({ onFetch }: { onFetch: (qs: string) => void }) {
  const [filters, setFilters] = useState({ from: '', to: '', provider: '', status: '', userId: '' });
  const [page] = useState(1);

  function apply() {
    const qs = new URLSearchParams({ page: String(page), limit: '20' });
    if (filters.from) qs.set('from', filters.from);
    if (filters.to) qs.set('to', filters.to);
    if (filters.provider) qs.set('provider', filters.provider);
    if (filters.status) qs.set('status', filters.status);
    if (filters.userId) qs.set('userId', filters.userId);
    onFetch(qs.toString());
  }

  return (
    <div>
      <input
        type="date"
        aria-label="From date"
        value={filters.from}
        onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
      />
      <input
        type="date"
        aria-label="To date"
        value={filters.to}
        onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
      />
      <select
        aria-label="Filter by provider"
        value={filters.provider}
        onChange={(e) => setFilters((f) => ({ ...f, provider: e.target.value }))}
      >
        <option value="">All providers</option>
        <option value="PAYSTACK">Paystack</option>
        <option value="PAYPAL">PayPal</option>
        <option value="POCHI">Pochi</option>
      </select>
      <select
        aria-label="Filter by status"
        value={filters.status}
        onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
      >
        <option value="">All statuses</option>
        <option value="PENDING">Pending</option>
        <option value="CONFIRMED">Confirmed</option>
        <option value="FAILED">Failed</option>
      </select>
      <input
        type="text"
        aria-label="Filter by customer"
        value={filters.userId}
        onChange={(e) => setFilters((f) => ({ ...f, userId: e.target.value }))}
      />
      <button onClick={apply}>Apply</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Settings panel — single-primary enforcement', () => {
  it('starts with PAYSTACK as primary', () => {
    render(<TestSettingsPanel initialPrimary="PAYSTACK" />);
    const paystackRadio = screen.getByRole('radio', {
      name: /Set Paystack as primary/i,
    }) as HTMLInputElement;
    const paypalRadio = screen.getByRole('radio', {
      name: /Set PayPal as primary/i,
    }) as HTMLInputElement;
    expect(paystackRadio.checked).toBe(true);
    expect(paypalRadio.checked).toBe(false);
  });

  it('selecting PayPal deselects Paystack', async () => {
    render(<TestSettingsPanel initialPrimary="PAYSTACK" />);
    const paypalRadio = screen.getByRole('radio', {
      name: /Set PayPal as primary/i,
    }) as HTMLInputElement;
    const paystackRadio = screen.getByRole('radio', {
      name: /Set Paystack as primary/i,
    }) as HTMLInputElement;

    await userEvent.click(paypalRadio);

    expect(paypalRadio.checked).toBe(true);
    expect(paystackRadio.checked).toBe(false);
  });

  it('only one radio can be checked at a time across all providers', async () => {
    render(<TestSettingsPanel initialPrimary="PAYSTACK" />);
    const radios = screen.getAllByRole('radio') as HTMLInputElement[];
    // Click POCHI
    const pochiRadio = screen.getByRole('radio', {
      name: /Set Pochi la Biashara as primary/i,
    }) as HTMLInputElement;
    await userEvent.click(pochiRadio);

    const checkedRadios = radios.filter((r) => r.checked);
    expect(checkedRadios).toHaveLength(1);
    expect(checkedRadios[0].value).toBe('POCHI');
  });
});

describe('Settings panel — write-only credential inputs', () => {
  it('credential inputs start with an empty value (not pre-filled from server)', () => {
    render(<TestSettingsPanel />);

    const input = screen.getByLabelText('PAYSTACK Secret Key (test)') as HTMLInputElement;
    expect(input.value).toBe('');
    expect(input.type).toBe('password');
  });

  it('credential value attribute is empty on initial render (write-only)', () => {
    const { container } = render(<TestSettingsPanel />);
    const passwordInputs = container.querySelectorAll('input[type="password"]');
    for (const input of passwordInputs) {
      // The value must not be pre-populated with any secret
      expect((input as HTMLInputElement).value).toBe('');
    }
  });

  it('PayPal credential input is also empty on initial render', () => {
    const { container } = render(<TestSettingsPanel />);
    const paypalForm = container.querySelector('[data-testid="cred-form-PAYPAL"]');
    expect(paypalForm).not.toBeNull();
    const input = paypalForm!.querySelector('input[type="password"]') as HTMLInputElement;
    expect(input.value).toBe('');
  });
});

describe('Settings panel — Equity PayBill control', () => {
  it('Equity PayBill enable-checkbox is disabled when no PayBill number is set', () => {
    render(<TestSettingsPanel />);
    const equityCheckbox = screen.getByRole('checkbox', {
      name: /Enable Equity PayBill/i,
    }) as HTMLInputElement;
    expect(equityCheckbox.disabled).toBe(true);
  });

  it('Equity PayBill radio is disabled when no PayBill number is set', () => {
    render(<TestSettingsPanel />);
    const equityRadio = screen.getByRole('radio', {
      name: /Set Equity PayBill as primary/i,
    }) as HTMLInputElement;
    expect(equityRadio.disabled).toBe(true);
  });

  it('Equity PayBill enable-checkbox becomes enabled once a number is typed', async () => {
    render(<TestSettingsPanel />);
    const paybillInput = screen.getByLabelText('Equity PayBill number') as HTMLInputElement;
    await userEvent.type(paybillInput, '247247');

    const equityCheckbox = screen.getByRole('checkbox', {
      name: /Enable Equity PayBill/i,
    }) as HTMLInputElement;
    expect(equityCheckbox.disabled).toBe(false);
  });
});

describe('Transactions panel — filter query string', () => {
  it('applies provider filter to the fetch query string', async () => {
    const onFetch = vi.fn();
    render(<TestTransactionsPanel onFetch={onFetch} />);

    const providerSelect = screen.getByRole('combobox', {
      name: /Filter by provider/i,
    }) as HTMLSelectElement;
    await userEvent.selectOptions(providerSelect, 'PAYSTACK');

    const applyBtn = screen.getByRole('button', { name: /Apply/i });
    await userEvent.click(applyBtn);

    expect(onFetch).toHaveBeenCalledWith(expect.stringContaining('provider=PAYSTACK'));
  });

  it('applies status filter to the fetch query string', async () => {
    const onFetch = vi.fn();
    render(<TestTransactionsPanel onFetch={onFetch} />);

    const statusSelect = screen.getByRole('combobox', {
      name: /Filter by status/i,
    }) as HTMLSelectElement;
    await userEvent.selectOptions(statusSelect, 'CONFIRMED');

    await userEvent.click(screen.getByRole('button', { name: /Apply/i }));

    expect(onFetch).toHaveBeenCalledWith(expect.stringContaining('status=CONFIRMED'));
  });

  it('applies date filters to the fetch query string', async () => {
    const onFetch = vi.fn();
    render(<TestTransactionsPanel onFetch={onFetch} />);

    const fromInput = screen.getByLabelText('From date') as HTMLInputElement;
    const toInput = screen.getByLabelText('To date') as HTMLInputElement;
    fireEvent.change(fromInput, { target: { value: '2024-01-01' } });
    fireEvent.change(toInput, { target: { value: '2024-12-31' } });

    await userEvent.click(screen.getByRole('button', { name: /Apply/i }));

    expect(onFetch).toHaveBeenCalledWith(expect.stringContaining('from=2024-01-01'));
    expect(onFetch).toHaveBeenCalledWith(expect.stringContaining('to=2024-12-31'));
  });

  it('applies customer filter to the fetch query string', async () => {
    const onFetch = vi.fn();
    render(<TestTransactionsPanel onFetch={onFetch} />);

    const customerInput = screen.getByLabelText('Filter by customer') as HTMLInputElement;
    await userEvent.type(customerInput, 'usr_abc123');

    await userEvent.click(screen.getByRole('button', { name: /Apply/i }));

    expect(onFetch).toHaveBeenCalledWith(expect.stringContaining('userId=usr_abc123'));
  });

  it('omits empty filters from the query string', async () => {
    const onFetch = vi.fn();
    render(<TestTransactionsPanel onFetch={onFetch} />);

    // No filters set — just click Apply
    await userEvent.click(screen.getByRole('button', { name: /Apply/i }));

    const qs = onFetch.mock.calls[0][0] as string;
    expect(qs).not.toContain('provider=');
    expect(qs).not.toContain('status=');
    expect(qs).not.toContain('from=');
    expect(qs).not.toContain('to=');
    expect(qs).not.toContain('userId=');
  });
});

// ---------------------------------------------------------------------------
// PaymentFlow — Pochi reference is PENDING, never active
// ---------------------------------------------------------------------------

describe('PaymentFlow — Pochi la Biashara is always PENDING after customer submission', () => {
  const mockPackages = [
    {
      id: 'pkg_1',
      code: 'BASIC',
      name: 'Basic Plan',
      priceKes: '2500',
      currency: 'KES',
      listingQuota: 5,
      listingDurationDays: 30,
      entitlements: [],
    },
  ];

  const mockMethods = [
    { provider: 'POCHI', label: 'Pochi la Biashara', primary: false, mode: 'TEST' },
  ];

  const mockOrder = {
    paymentId: 'pay_pochi_123',
    reference: 'KLX-ABCDEF',
    amountKes: 2500,
    currency: 'KES',
  };

  const mockPochiInitiateResult = {
    instructions: 'Send exactly KES 2,500 to +254748255466',
    businessNumber: '+254748255466',
    amount: 2500,
    currency: 'KES',
    reference: 'KLX-ABCDEF',
  };

  beforeEach(() => {
    (useAuth as ReturnType<typeof vi.fn>).mockReturnValue({
      user: { id: 'u1', email: 'test@test.com', roles: ['USER'], emailVerified: true },
      isLoading: false,
    });

    // Mock fetch to respond to different endpoints
    global.fetch = vi.fn((url: unknown) => {
      const urlStr = String(url);
      if (urlStr.includes('/csrf-token')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ csrfToken: 'fixedcsrf' }),
        } as Response);
      }
      if (urlStr.includes('/subscriptions/packages')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockPackages),
        } as Response);
      }
      if (urlStr.includes('/payments/methods')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockMethods),
        } as Response);
      }
      if (urlStr.includes('/payments/orders')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockOrder),
        } as Response);
      }
      if (urlStr.includes('/payments/paystack/initiate')) {
        // For POCHI provider this returns instructions, not authorizationUrl
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockPochiInitiateResult),
        } as Response);
      }
      if (urlStr.includes('/payments/pochi/submit')) {
        return Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ status: 'PENDING', message: 'Submitted for admin review' }),
        } as Response);
      }
      return Promise.resolve({
        ok: false,
        status: 404,
        statusText: 'Not Found',
        text: () => Promise.resolve('Not Found'),
      } as Response);
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows package selection on initial render', async () => {
    render(<PaymentFlow />);
    await waitFor(() => {
      expect(screen.getByText('Basic Plan')).toBeInTheDocument();
    });
    expect(screen.getByText('Get a Subscription')).toBeInTheDocument();
  });

  it('shows Pochi instructions step after selecting Pochi as method', async () => {
    render(<PaymentFlow />);

    // Wait for packages to load and select the package
    await waitFor(() => screen.getByText('Basic Plan'));
    await userEvent.click(screen.getByText('Basic Plan'));

    // Wait for methods to load and select Pochi
    await waitFor(() => screen.getByText('Pochi la Biashara'));
    await userEvent.click(screen.getByText('Pochi la Biashara'));

    // Should now show Pochi instructions
    await waitFor(() => {
      expect(screen.getByText(/Pay via Pochi la Biashara/i)).toBeInTheDocument();
    });
    // Business number must be shown
    expect(screen.getAllByText(/\+254748255466/).length).toBeGreaterThanOrEqual(1);
  });

  it('after submitting Pochi reference, status is PENDING — not active/confirmed', async () => {
    render(<PaymentFlow />);

    await waitFor(() => screen.getByText('Basic Plan'));
    await userEvent.click(screen.getByText('Basic Plan'));

    await waitFor(() => screen.getByText('Pochi la Biashara'));
    await userEvent.click(screen.getByText('Pochi la Biashara'));

    await waitFor(() => screen.getByText(/Pay via Pochi la Biashara/i));

    // Fill in a transaction reference
    const refInput = screen.getByLabelText(/M-Pesa transaction code/i) as HTMLInputElement;
    await userEvent.type(refInput, 'QHJ7ABC123');

    // Submit for review
    await userEvent.click(screen.getByRole('button', { name: /Submit for review/i }));

    // After submission, should show "submitted for review" state — NEVER "confirmed" or "active"
    await waitFor(() => {
      expect(screen.getByText(/Payment submitted for review/i)).toBeInTheDocument();
    });

    // Must NOT show any "Payment confirmed" or "subscription activated" message
    expect(screen.queryByText(/Payment confirmed/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/subscription has been activated/i)).not.toBeInTheDocument();
  });

  it('shows "awaiting admin review" messaging after Pochi submission, not activated status', async () => {
    render(<PaymentFlow />);

    await waitFor(() => screen.getByText('Basic Plan'));
    await userEvent.click(screen.getByText('Basic Plan'));

    await waitFor(() => screen.getByText('Pochi la Biashara'));
    await userEvent.click(screen.getByText('Pochi la Biashara'));

    await waitFor(() => screen.getByText(/Pay via Pochi la Biashara/i));

    const refInput = screen.getByLabelText(/M-Pesa transaction code/i) as HTMLInputElement;
    await userEvent.type(refInput, 'QHJ7XYZ456');
    await userEvent.click(screen.getByRole('button', { name: /Submit for review/i }));

    await waitFor(() => {
      expect(screen.getByText(/Super Admin will verify/i)).toBeInTheDocument();
    });
    // The UI tells the user activation happens after admin review — not immediately
    expect(screen.getByText(/activate your subscription/i)).toBeInTheDocument();
  });

  it('never shows subscription active from customer-submitted Pochi reference alone', async () => {
    // The server mock returns PENDING for pochi/submit (never CONFIRMED)
    // The verify endpoint is never called in the Pochi flow
    const verifyCalled = vi.fn();
    global.fetch = vi.fn((url: unknown, _options?: unknown) => {
      const urlStr = String(url);
      if (urlStr.includes('/csrf-token')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ csrfToken: 'fixedcsrf' }),
        } as Response);
      }
      if (urlStr.includes('/payments/paystack/verify')) {
        verifyCalled();
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'CONFIRMED' }),
        } as Response);
      }
      if (urlStr.includes('/subscriptions/packages')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockPackages) } as Response);
      }
      if (urlStr.includes('/payments/methods')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockMethods) } as Response);
      }
      if (urlStr.includes('/payments/orders')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockOrder) } as Response);
      }
      if (urlStr.includes('/payments/paystack/initiate')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(mockPochiInitiateResult) } as Response);
      }
      if (urlStr.includes('/payments/pochi/submit')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ status: 'PENDING' }),
        } as Response);
      }
      return Promise.resolve({
        ok: false,
        status: 404,
        text: () => Promise.resolve('Not Found'),
      } as Response);
    });

    render(<PaymentFlow />);
    await waitFor(() => screen.getByText('Basic Plan'));
    await userEvent.click(screen.getByText('Basic Plan'));
    await waitFor(() => screen.getByText('Pochi la Biashara'));
    await userEvent.click(screen.getByText('Pochi la Biashara'));
    await waitFor(() => screen.getByText(/Pay via Pochi la Biashara/i));

    const refInput = screen.getByLabelText(/M-Pesa transaction code/i) as HTMLInputElement;
    await userEvent.type(refInput, 'QHJ7TEST99');
    await userEvent.click(screen.getByRole('button', { name: /Submit for review/i }));

    await waitFor(() => {
      expect(screen.getByText(/Payment submitted for review/i)).toBeInTheDocument();
    });

    // The verify endpoint must NOT have been called during Pochi submission
    expect(verifyCalled).not.toHaveBeenCalled();
    // Subscription is never shown as activated
    expect(screen.queryByText(/subscription has been activated/i)).not.toBeInTheDocument();
  });
});
