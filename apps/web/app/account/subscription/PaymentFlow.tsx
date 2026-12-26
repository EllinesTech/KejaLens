'use client';

/**
 * PaymentFlow — customer-facing payment initiation component.
 *
 * Security rules enforced here:
 * - Package activation is NEVER computed on the frontend. The displayed status
 *   comes only from POST /payments/paystack/verify/:paymentId (or the pending
 *   status returned for Pochi). Browser redirects and URL parameters are
 *   display hints only; they never trigger activation.
 * - No payment credentials or provider secrets are referenced in this file.
 * - The Pochi transaction reference is submitted to the server as PENDING;
 *   the UI shows "awaiting admin review" and nothing else.
 */

import React, { useEffect, useRef, useState } from 'react';
import { getEnv } from '../../../lib/env';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface Package {
  id: string;
  code: string;
  name: string;
  priceKes: string;
  currency: string;
  listingQuota: number;
  listingDurationDays: number;
  entitlements: string[];
}

interface PaymentMethod {
  provider: string;
  label: string;
  primary: boolean;
  mode: string;
}

interface OrderResult {
  paymentId: string;
  reference: string;
  amountKes: number;
  currency: string;
}

interface InitiateResult {
  authorizationUrl?: string;
  instructions?: string;
  businessNumber?: string;
  amount?: number;
  currency?: string;
  reference?: string;
}

interface VerifyResult {
  status: string;
  subscriptionId?: string;
  expiresAt?: string;
}

type FlowStep =
  | 'select-package'
  | 'select-method'
  | 'paystack-redirect'
  | 'paystack-verifying'
  | 'pochi-instructions'
  | 'pochi-submitted'
  | 'paypal-redirect'
  | 'paypal-verifying'
  | 'confirmed'
  | 'failed';

// ---------------------------------------------------------------------------
// API helpers (no credentials exposed)
// ---------------------------------------------------------------------------
function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// PaymentFlow component
// ---------------------------------------------------------------------------
export function PaymentFlow({ onDone }: { onDone?: () => void }) {
  const [step, setStep] = useState<FlowStep>('select-package');
  const [packages, setPackages] = useState<Package[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [selectedPkg, setSelectedPkg] = useState<Package | null>(null);
  const [order, setOrder] = useState<OrderResult | null>(null);
  const [initResult, setInitResult] = useState<InitiateResult | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const [customerRef, setCustomerRef] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Load packages on mount
  useEffect(() => {
    apiFetch<Package[]>('/subscriptions/packages').then(setPackages).catch(() => {});
  }, []);

  function clearError() { setError(null); }

  // -------------------------------------------------------------------------
  // Step: select a package
  // -------------------------------------------------------------------------
  async function selectPackage(pkg: Package) {
    setSelectedPkg(pkg);
    clearError();
    setLoading(true);
    try {
      // Load enabled payment methods
      const methodsData = await apiFetch<PaymentMethod[]>('/payments/methods');
      setMethods(methodsData);
      setStep('select-method');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // -------------------------------------------------------------------------
  // Step: create order then initiate via chosen provider
  // -------------------------------------------------------------------------
  async function initiatePayment(providerKey: string) {
    if (!selectedPkg) return;
    clearError();
    setLoading(true);
    try {
      // 1. Create a unique pending order
      const ord = await apiFetch<OrderResult>('/payments/orders', {
        method: 'POST',
        body: JSON.stringify({ packageId: selectedPkg.id }),
      });
      setOrder(ord);

      // 2. Initiate via the chosen provider
      if (providerKey === 'PAYSTACK') {
        const result = await apiFetch<InitiateResult>('/payments/paystack/initiate', {
          method: 'POST',
          body: JSON.stringify({ paymentId: ord.paymentId }),
        });
        setInitResult(result);
        if (result.authorizationUrl) {
          setStep('paystack-redirect');
          // Open in same tab; on return the user triggers server-side verify
          window.location.href = result.authorizationUrl;
        }
      } else if (providerKey === 'PAYPAL') {
        const result = await apiFetch<InitiateResult>('/payments/paypal/create-order', {
          method: 'POST',
          body: JSON.stringify({ paymentId: ord.paymentId }),
        });
        setInitResult(result);
        if (result.authorizationUrl) {
          setStep('paypal-redirect');
          window.location.href = result.authorizationUrl;
        }
      } else if (providerKey === 'POCHI') {
        const result = await apiFetch<InitiateResult>('/payments/paystack/initiate', {
          method: 'POST',
          // The service dispatches to the Pochi provider for POCHI orders;
          // we reuse the initiate endpoint which returns instructions for Pochi.
          body: JSON.stringify({ paymentId: ord.paymentId }),
        });
        setInitResult(result);
        setStep('pochi-instructions');
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // -------------------------------------------------------------------------
  // Step: Paystack — server-side verify after redirect return
  // -------------------------------------------------------------------------
  async function verifyPaystack() {
    if (!order) return;
    clearError();
    setLoading(true);
    setStep('paystack-verifying');
    try {
      // This is the ONLY path that can mark a payment as successful.
      // The server independently verifies with Paystack; we never trust URL params.
      const result = await apiFetch<VerifyResult>(`/payments/paystack/verify/${order.paymentId}`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setVerifyResult(result);
      setStep(result.status === 'CONFIRMED' ? 'confirmed' : 'failed');
      if (result.status === 'CONFIRMED') onDone?.();
    } catch (e) {
      setError((e as Error).message);
      setStep('failed');
    } finally {
      setLoading(false);
    }
  }

  // -------------------------------------------------------------------------
  // Step: Pochi — submit customer reference (stays PENDING, never activates)
  // -------------------------------------------------------------------------
  async function submitPochiReference() {
    if (!order || !customerRef.trim()) return;
    clearError();
    setLoading(true);
    try {
      if (screenshotFile) {
        // Multipart submission with screenshot
        const form = new FormData();
        form.append('paymentId', order.paymentId);
        form.append('customerSubmittedRef', customerRef.trim());
        form.append('screenshot', screenshotFile);
        const res = await fetch(`${apiBase()}/payments/pochi/submit`, {
          method: 'POST',
          credentials: 'include',
          body: form,
        });
        if (!res.ok) throw new Error(await res.text().catch(() => res.statusText));
      } else {
        // JSON submission
        await apiFetch('/payments/pochi/submit', {
          method: 'POST',
          body: JSON.stringify({ paymentId: order.paymentId, customerSubmittedRef: customerRef.trim() }),
        });
      }
      // Status is always PENDING after Pochi submission. Activation only happens
      // when a Super Admin approves it server-side.
      setStep('pochi-submitted');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="border border-surface rounded-xl p-6 mt-6">
      <h2 className="text-lg font-semibold text-ink mb-4">Get a Subscription</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 text-sm text-red-700">
          {error}
          <button onClick={clearError} className="ml-2 underline text-xs">Dismiss</button>
        </div>
      )}

      {/* Select package */}
      {step === 'select-package' && (
        <div>
          <p className="text-sm text-ink-secondary mb-4">Choose a package to continue.</p>
          {packages.length === 0 && <p className="text-muted text-sm">Loading packages…</p>}
          <div className="space-y-3">
            {packages.map(pkg => (
              <button
                key={pkg.id}
                onClick={() => selectPackage(pkg)}
                disabled={loading}
                className="w-full text-left border border-surface rounded-xl p-4 hover:border-primary/50 hover:bg-primary/5 transition-colors disabled:opacity-50">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-ink">{pkg.name}</span>
                  <span className="text-primary font-semibold text-sm">
                    {pkg.currency} {parseFloat(pkg.priceKes).toLocaleString('en-KE')}
                  </span>
                </div>
                <p className="text-xs text-muted mt-1">
                  {pkg.listingQuota} listings · {pkg.listingDurationDays} days
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Select payment method */}
      {step === 'select-method' && selectedPkg && (
        <div>
          <p className="text-sm text-ink-secondary mb-1">
            Package: <strong className="text-ink">{selectedPkg.name}</strong> —{' '}
            {selectedPkg.currency} {parseFloat(selectedPkg.priceKes).toLocaleString('en-KE')}
          </p>
          <p className="text-sm text-ink-secondary mb-4">Select a payment method.</p>

          {methods.length === 0 && (
            <p className="text-muted text-sm">No payment methods are currently available.</p>
          )}

          <div className="space-y-3">
            {methods.map(m => (
              <button
                key={m.provider}
                onClick={() => initiatePayment(m.provider)}
                disabled={loading}
                className="w-full text-left border border-surface rounded-xl p-4 hover:border-primary/50 hover:bg-primary/5 transition-colors disabled:opacity-50">
                <div className="flex justify-between items-center">
                  <span className="font-medium text-ink">{m.label}</span>
                  {m.primary && (
                    <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded">Recommended</span>
                  )}
                </div>
              </button>
            ))}
          </div>

          <button onClick={() => { setStep('select-package'); setMethods([]); }}
            className="mt-4 text-xs text-muted underline">
            ← Back to packages
          </button>
        </div>
      )}

      {/* Paystack redirect in progress */}
      {step === 'paystack-redirect' && (
        <div className="text-center py-6">
          <p className="text-sm text-ink-secondary mb-4">
            Redirecting to Paystack… If you are not redirected automatically, click below.
          </p>
          {initResult?.authorizationUrl && (
            <a href={initResult.authorizationUrl}
              className="text-primary underline text-sm">
              Open Paystack payment page
            </a>
          )}
          <div className="mt-6">
            <p className="text-xs text-muted mb-2">
              After completing payment, return here and click the button below to verify.
            </p>
            <button onClick={verifyPaystack}
              className="bg-primary text-white text-sm px-4 py-2 rounded hover:bg-primary/90">
              I have completed payment — verify now
            </button>
          </div>
        </div>
      )}

      {/* Paystack verifying */}
      {step === 'paystack-verifying' && (
        <div className="text-center py-6">
          <p className="text-sm text-ink-secondary">Verifying your payment with Paystack…</p>
        </div>
      )}

      {/* PayPal redirect */}
      {step === 'paypal-redirect' && (
        <div className="text-center py-6">
          <p className="text-sm text-ink-secondary mb-4">Redirecting to PayPal…</p>
          {initResult?.authorizationUrl && (
            <a href={initResult.authorizationUrl} className="text-primary underline text-sm">
              Open PayPal payment page
            </a>
          )}
          <p className="text-xs text-muted mt-4">
            Your subscription will be activated once PayPal confirms the payment server-side.
          </p>
        </div>
      )}

      {/* Pochi la Biashara instructions */}
      {step === 'pochi-instructions' && order && (
        <div>
          <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-4">
            <h3 className="text-sm font-semibold text-ink mb-2">Pay via Pochi la Biashara</h3>
            <p className="text-sm text-ink mb-1">
              Business number: <strong className="font-mono">+254748255466</strong>
            </p>
            <p className="text-sm text-ink mb-1">
              Amount: <strong>{order.currency} {order.amountKes.toLocaleString('en-KE')}</strong>
            </p>
            <p className="text-sm text-ink">
              Payment reference:{' '}
              <strong className="font-mono text-primary">{order.reference}</strong>
            </p>
            <p className="text-xs text-muted mt-2">
              Send exactly the amount above and use the reference above as your account name or note.
              Your subscription will be activated after a Super Admin reviews and approves your payment.
            </p>
            {initResult?.instructions && (
              <p className="text-xs text-ink-secondary mt-2 whitespace-pre-wrap">{initResult.instructions}</p>
            )}
          </div>

          <p className="text-sm font-medium text-ink mb-3">
            After sending the payment, enter your M-Pesa transaction code below.
          </p>
          <label className="block text-xs text-ink-secondary mb-1">
            M-Pesa transaction code (e.g. QHJ7XXXXXX)
          </label>
          <input
            type="text"
            value={customerRef}
            onChange={e => setCustomerRef(e.target.value)}
            placeholder="e.g. QHJ7XXXXXX"
            className="w-full border border-surface rounded px-3 py-2 text-sm text-ink mb-3"
            aria-label="M-Pesa transaction code"
          />

          <label className="block text-xs text-ink-secondary mb-1">
            Screenshot (optional, max 10 MB)
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={e => setScreenshotFile(e.target.files?.[0] ?? null)}
            className="text-xs text-ink mb-3"
            aria-label="Payment screenshot"
          />
          {screenshotFile && (
            <p className="text-xs text-muted mb-3">
              Selected: {screenshotFile.name} ({(screenshotFile.size / 1024).toFixed(0)} KB)
            </p>
          )}

          <button
            onClick={submitPochiReference}
            disabled={loading || !customerRef.trim()}
            className="bg-primary text-white text-sm px-4 py-2 rounded hover:bg-primary/90 disabled:opacity-50">
            {loading ? 'Submitting…' : 'Submit for review'}
          </button>
          <p className="text-xs text-muted mt-2">
            Submitting your code does NOT activate your subscription. Activation happens only
            after Super Admin verification.
          </p>
        </div>
      )}

      {/* Pochi submitted — awaiting admin review */}
      {step === 'pochi-submitted' && (
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-yellow-100 mb-4">
            <span className="text-yellow-700 text-xl">⏳</span>
          </div>
          <h3 className="text-base font-semibold text-ink mb-2">Payment submitted for review</h3>
          <p className="text-sm text-ink-secondary max-w-sm mx-auto">
            Your M-Pesa transaction code has been received. A Super Admin will verify your payment
            and activate your subscription. You will be notified once it is approved.
          </p>
          <p className="text-xs text-muted mt-3">
            Reference: <span className="font-mono">{order?.reference}</span>
          </p>
        </div>
      )}

      {/* Confirmed */}
      {step === 'confirmed' && (
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mb-4">
            <span className="text-green-700 text-xl">✓</span>
          </div>
          <h3 className="text-base font-semibold text-ink mb-2">Payment confirmed</h3>
          <p className="text-sm text-ink-secondary">
            Your subscription has been activated.
            {verifyResult?.expiresAt && (
              <> It expires on {new Date(verifyResult.expiresAt).toLocaleDateString('en-KE')}.</>
            )}
          </p>
        </div>
      )}

      {/* Failed */}
      {step === 'failed' && (
        <div className="text-center py-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mb-4">
            <span className="text-red-700 text-xl">✗</span>
          </div>
          <h3 className="text-base font-semibold text-ink mb-2">Payment not confirmed</h3>
          <p className="text-sm text-ink-secondary mb-4">
            {verifyResult?.status === 'PENDING'
              ? 'Your payment is still pending. Please try verifying again shortly.'
              : 'The payment could not be verified. Please try again or choose a different method.'}
          </p>
          <button
            onClick={() => { setStep('select-package'); setOrder(null); setInitResult(null); setVerifyResult(null); setError(null); }}
            className="text-primary underline text-sm">
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
