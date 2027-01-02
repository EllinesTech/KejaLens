'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import { apiFetch } from '../../../../lib/api-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface ProviderConfig {
  provider: string;
  enabled: boolean;
  mode: 'TEST' | 'LIVE';
  configured: boolean;
  primary?: boolean;
}

interface PaymentSettings {
  primaryProvider: string;
  testMode: boolean;
  pochiInstructions: string | null;
  equityPaybill: string | null;
  providers: ProviderConfig[];
}

interface Transaction {
  id: string;
  userId: string | null;
  provider: string;
  reference: string;
  amountKes: string;
  currency: string;
  status: string;
  mode: string | null;
  createdAt: string;
  confirmedAt: string | null;
  failureReason: string | null;
  customerSubmittedRef: string | null;
  reviewNote: string | null;
  refundStatus: string | null;
}

interface PagedTransactions {
  data: Transaction[];
  meta: { total: number; page: number; limit: number; pages: number };
}

interface ReportsSummary {
  totalRevenue: number;
  successfulCount: number;
  failedCount: number;
  pendingCount: number;
  byProvider: Array<{ provider: string; count: number; revenue: number }>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
/**
 * Typed wrapper over the shared CSRF-aware client: keeps this page's
 * "throw on non-2xx, return parsed JSON" contract while letting api-client
 * own the base URL, credentials and X-CSRF-Token attachment.
 */
async function apiJson(path: string, options?: RequestInit) {
  const res = await apiFetch(path, options);
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<unknown>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    CONFIRMED: 'bg-green-100 text-green-800',
    PENDING: 'bg-yellow-100 text-yellow-800',
    FAILED: 'bg-red-100 text-red-800',
    EXPIRED: 'bg-gray-100 text-gray-600',
    REFUNDED: 'bg-blue-100 text-blue-800',
  };
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded ${map[status] ?? 'bg-surface text-ink-secondary'}`}>
      {status}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Transactions panel
// ---------------------------------------------------------------------------
function TransactionsPanel() {
  const [txns, setTxns] = useState<PagedTransactions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({ from: '', to: '', provider: '', status: '', userId: '' });
  const [page, setPage] = useState(1);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(page), limit: '20' });
      if (filters.from) qs.set('from', filters.from);
      if (filters.to) qs.set('to', filters.to);
      if (filters.provider) qs.set('provider', filters.provider);
      if (filters.status) qs.set('status', filters.status);
      if (filters.userId) qs.set('userId', filters.userId);
      const data = await apiJson(`/admin/payments/transactions?${qs}`);
      setTxns(data as PagedTransactions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => { load(); }, [load]);

  async function handleAction(id: string, action: 'approve' | 'reject' | 'refund', extra?: Record<string, unknown>) {
    setActionLoading(id);
    setActionMsg(null);
    try {
      await apiJson(`/admin/payments/${id}/${action}`, { method: 'POST', body: JSON.stringify(extra ?? {}) });
      setActionMsg(`${action.charAt(0).toUpperCase() + action.slice(1)} applied`);
      await load();
    } catch (e) {
      setActionMsg(`Error: ${(e as Error).message}`);
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink mb-4">Transactions</h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <input type="date" value={filters.from} onChange={e => setFilters(f => ({ ...f, from: e.target.value }))}
          className="border border-surface rounded px-2 py-1 text-sm text-ink" aria-label="From date" />
        <input type="date" value={filters.to} onChange={e => setFilters(f => ({ ...f, to: e.target.value }))}
          className="border border-surface rounded px-2 py-1 text-sm text-ink" aria-label="To date" />
        <select value={filters.provider} onChange={e => setFilters(f => ({ ...f, provider: e.target.value }))}
          className="border border-surface rounded px-2 py-1 text-sm text-ink bg-white" aria-label="Filter by provider">
          <option value="">All providers</option>
          <option value="PAYSTACK">Paystack</option>
          <option value="PAYPAL">PayPal</option>
          <option value="POCHI">Pochi</option>
          <option value="EQUITY">Equity</option>
        </select>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
          className="border border-surface rounded px-2 py-1 text-sm text-ink bg-white" aria-label="Filter by status">
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="FAILED">Failed</option>
          <option value="EXPIRED">Expired</option>
          <option value="REFUNDED">Refunded</option>
        </select>
        <input type="text" placeholder="Customer ID" value={filters.userId}
          onChange={e => setFilters(f => ({ ...f, userId: e.target.value }))}
          className="border border-surface rounded px-2 py-1 text-sm text-ink w-40" aria-label="Filter by customer" />
        <button onClick={() => { setPage(1); load(); }}
          className="bg-primary text-white text-sm px-3 py-1 rounded hover:bg-primary/90">
          Apply
        </button>
      </div>

      {actionMsg && (
        <p className="text-sm mb-2 text-primary">{actionMsg}</p>
      )}

      {error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : loading ? (
        <p className="text-muted text-sm">Loading…</p>
      ) : !txns || txns.data.length === 0 ? (
        <p className="text-muted text-sm">No transactions found.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-surface">
            <table className="min-w-full text-sm">
              <thead className="bg-surface text-ink-secondary">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Reference</th>
                  <th className="px-3 py-2 text-left font-medium">Customer</th>
                  <th className="px-3 py-2 text-left font-medium">Provider</th>
                  <th className="px-3 py-2 text-left font-medium">Amount</th>
                  <th className="px-3 py-2 text-left font-medium">Status</th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                  <th className="px-3 py-2 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {txns.data.map((tx) => (
                  <tr key={tx.id} className="border-t border-surface hover:bg-surface/50">
                    <td className="px-3 py-2 font-mono text-xs">{tx.reference}</td>
                    <td className="px-3 py-2 text-ink-secondary text-xs">{tx.userId ?? '—'}</td>
                    <td className="px-3 py-2">{tx.provider}</td>
                    <td className="px-3 py-2 font-medium">
                      {tx.currency} {parseFloat(tx.amountKes).toLocaleString('en-KE')}
                    </td>
                    <td className="px-3 py-2"><StatusBadge status={tx.status} /></td>
                    <td className="px-3 py-2 text-ink-secondary text-xs">
                      {new Date(tx.createdAt).toLocaleDateString('en-KE')}
                    </td>
                    <td className="px-3 py-2 flex gap-1 flex-wrap">
                      {tx.status === 'PENDING' && tx.provider === 'POCHI' && (
                        <>
                          <button
                            disabled={actionLoading === tx.id}
                            onClick={() => handleAction(tx.id, 'approve')}
                            className="text-xs bg-green-600 text-white px-2 py-0.5 rounded hover:bg-green-700 disabled:opacity-50">
                            Approve
                          </button>
                          <button
                            disabled={actionLoading === tx.id}
                            onClick={() => {
                              const reason = window.prompt('Rejection reason:');
                              if (reason) handleAction(tx.id, 'reject', { reason });
                            }}
                            className="text-xs bg-red-600 text-white px-2 py-0.5 rounded hover:bg-red-700 disabled:opacity-50">
                            Reject
                          </button>
                        </>
                      )}
                      {tx.status === 'CONFIRMED' && (
                        <button
                          disabled={actionLoading === tx.id}
                          onClick={() => handleAction(tx.id, 'refund', {})}
                          className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded hover:bg-blue-700 disabled:opacity-50">
                          Refund
                        </button>
                      )}
                      {tx.failureReason && (
                        <span className="text-xs text-red-500" title={tx.failureReason}>⚠</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 mt-3 items-center text-sm">
            <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
              className="px-2 py-1 border border-surface rounded disabled:opacity-40">‹ Prev</button>
            <span className="text-muted">Page {txns.meta.page} / {txns.meta.pages}</span>
            <button disabled={page >= txns.meta.pages} onClick={() => setPage(p => p + 1)}
              className="px-2 py-1 border border-surface rounded disabled:opacity-40">Next ›</button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Failures panel
// ---------------------------------------------------------------------------
function FailuresPanel() {
  const [failures, setFailures] = useState<Transaction[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiJson('/admin/payments/failures')
      .then(d => setFailures(d as Transaction[]))
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink mb-4">Payment Failures</h2>
      {error ? <p className="text-red-600 text-sm">{error}</p>
        : loading ? <p className="text-muted text-sm">Loading…</p>
        : !failures || failures.length === 0 ? <p className="text-muted text-sm">No recent failures.</p>
        : (
          <div className="overflow-x-auto rounded-xl border border-surface">
            <table className="min-w-full text-sm">
              <thead className="bg-surface text-ink-secondary">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">Reference</th>
                  <th className="px-3 py-2 text-left font-medium">Provider</th>
                  <th className="px-3 py-2 text-left font-medium">Amount</th>
                  <th className="px-3 py-2 text-left font-medium">Reason</th>
                  <th className="px-3 py-2 text-left font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {failures.map(tx => (
                  <tr key={tx.id} className="border-t border-surface">
                    <td className="px-3 py-2 font-mono text-xs">{tx.reference}</td>
                    <td className="px-3 py-2">{tx.provider}</td>
                    <td className="px-3 py-2">{tx.currency} {parseFloat(tx.amountKes).toLocaleString('en-KE')}</td>
                    <td className="px-3 py-2 text-red-600 text-xs">{tx.failureReason ?? '—'}</td>
                    <td className="px-3 py-2 text-ink-secondary text-xs">
                      {new Date(tx.createdAt).toLocaleDateString('en-KE')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reports panel
// ---------------------------------------------------------------------------
function ReportsPanel() {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiJson('/admin/payments/reports/summary')
      .then(d => setSummary(d as ReportsSummary))
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink mb-4">Reports</h2>
      {error ? <p className="text-red-600 text-sm">{error}</p>
        : loading ? <p className="text-muted text-sm">Loading…</p>
        : !summary ? null
        : (
          <>
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-green-50 rounded-xl p-4">
                <p className="text-xs text-green-700 font-medium">Total Revenue</p>
                <p className="text-xl font-bold text-green-900 mt-1">
                  KES {summary.totalRevenue.toLocaleString('en-KE')}
                </p>
              </div>
              <div className="bg-primary/5 rounded-xl p-4">
                <p className="text-xs text-primary font-medium">Successful</p>
                <p className="text-xl font-bold text-ink mt-1">{summary.successfulCount}</p>
              </div>
              <div className="bg-red-50 rounded-xl p-4">
                <p className="text-xs text-red-600 font-medium">Failed</p>
                <p className="text-xl font-bold text-ink mt-1">{summary.failedCount}</p>
              </div>
            </div>
            <h3 className="text-sm font-semibold text-ink-secondary mb-2">By Provider</h3>
            <div className="rounded-xl border border-surface overflow-hidden">
              <table className="min-w-full text-sm">
                <thead className="bg-surface text-ink-secondary">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Provider</th>
                    <th className="px-3 py-2 text-left font-medium">Transactions</th>
                    <th className="px-3 py-2 text-left font-medium">Revenue (KES)</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.byProvider.map(row => (
                    <tr key={row.provider} className="border-t border-surface">
                      <td className="px-3 py-2">{row.provider}</td>
                      <td className="px-3 py-2">{row.count}</td>
                      <td className="px-3 py-2">{row.revenue.toLocaleString('en-KE')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Settings panel (SUPER_ADMIN only)
// ---------------------------------------------------------------------------
const PROVIDER_KEYS = ['PAYSTACK', 'PAYPAL', 'POCHI', 'EQUITY'] as const;
type ProviderKey = (typeof PROVIDER_KEYS)[number];

const PROVIDER_LABELS: Record<ProviderKey, string> = {
  PAYSTACK: 'Paystack',
  PAYPAL: 'PayPal',
  POCHI: 'Pochi la Biashara',
  EQUITY: 'Equity PayBill',
};

function SettingsPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  // Local draft state
  const [primary, setPrimary] = useState<string>('PAYSTACK');
  const [testMode, setTestMode] = useState(true);
  const [pochiInstructions, setPochiInstructions] = useState('');
  const [equityPaybill, setEquityPaybill] = useState('');
  const [providerEnabled, setProviderEnabled] = useState<Record<string, boolean>>({});
  const [providerMode, setProviderMode] = useState<Record<string, 'TEST' | 'LIVE'>>({});

  // Credentials forms (write-only: values are always blank on load)
  const [credentialInputs, setCredentialInputs] = useState<Record<string, Record<string, string>>>({});
  const [credMsg, setCredMsg] = useState<string | null>(null);

  useEffect(() => {
    apiJson('/admin/payments/settings')
      .then(d => {
        const s = d as PaymentSettings;
        setSettings(s);
        setPrimary(s.primaryProvider);
        setTestMode(s.testMode);
        setPochiInstructions(s.pochiInstructions ?? '');
        setEquityPaybill(s.equityPaybill ?? '');
        const en: Record<string, boolean> = {};
        const mo: Record<string, 'TEST' | 'LIVE'> = {};
        for (const p of s.providers) {
          en[p.provider] = p.enabled;
          mo[p.provider] = p.mode;
        }
        setProviderEnabled(en);
        setProviderMode(mo);
      })
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  async function saveSettings() {
    setSaving(true);
    setSaveMsg(null);
    try {
      await apiJson('/admin/payments/settings', {
        method: 'PUT',
        body: JSON.stringify({
          primaryProvider: primary,
          testMode,
          pochiInstructions: pochiInstructions || null,
          equityPaybill: equityPaybill || null,
          providers: PROVIDER_KEYS.map(k => ({
            provider: k,
            enabled: providerEnabled[k] ?? false,
            mode: providerMode[k] ?? 'TEST',
          })),
        }),
      });
      setSaveMsg('Settings saved.');
    } catch (e) {
      setSaveMsg(`Error: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  async function saveCredentials(providerKey: string) {
    setCredMsg(null);
    const creds = credentialInputs[providerKey] ?? {};
    try {
      await apiJson(`/admin/payments/credentials/${providerKey}`, {
        method: 'PUT',
        body: JSON.stringify(creds),
      });
      setCredMsg(`Credentials updated for ${PROVIDER_LABELS[providerKey as ProviderKey] ?? providerKey}.`);
      // Clear inputs after save (write-only pattern: never re-render stored secrets)
      setCredentialInputs(prev => ({ ...prev, [providerKey]: {} }));
    } catch (e) {
      setCredMsg(`Error: ${(e as Error).message}`);
    }
  }

  if (!isSuperAdmin) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 text-sm text-yellow-800">
        Settings are restricted to Super Administrators.
      </div>
    );
  }

  if (error) return <p className="text-red-600 text-sm">{error}</p>;
  if (loading) return <p className="text-muted text-sm">Loading settings…</p>;

  return (
    <div>
      <h2 className="text-lg font-semibold text-ink mb-4">Payments & Billing Settings</h2>

      {/* Provider toggles */}
      <div className="bg-white rounded-xl border border-surface p-4 mb-4">
        <h3 className="text-sm font-semibold text-ink-secondary mb-3">Payment Providers</h3>
        <p className="text-xs text-muted mb-3">
          Select exactly one primary provider. Disabling a provider does not delete its transaction history.
        </p>

        {PROVIDER_KEYS.map(key => {
          const pc = settings?.providers.find(p => p.provider === key);
          const isEquity = key === 'EQUITY';
          const equityReady = isEquity && !!equityPaybill;
          const disabled = isEquity && !equityReady;

          return (
            <div key={key} className="flex items-center gap-3 mb-3 pb-3 border-b border-surface last:border-0 last:mb-0 last:pb-0">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!disabled && (providerEnabled[key] ?? false)}
                  disabled={disabled}
                  onChange={e => setProviderEnabled(prev => ({ ...prev, [key]: e.target.checked }))}
                  className="w-4 h-4 accent-primary"
                  aria-label={`Enable ${PROVIDER_LABELS[key]}`}
                />
                <span className="text-sm font-medium text-ink">{PROVIDER_LABELS[key]}</span>
              </label>
              {isEquity && !equityReady && (
                <span className="text-xs text-muted">(PayBill number required)</span>
              )}
              {pc?.configured && (
                <span className="text-xs bg-green-100 text-green-800 px-1.5 py-0.5 rounded">configured</span>
              )}
              {/* Primary radio — enforce single selection */}
              <label className="ml-auto flex items-center gap-1 text-xs text-ink-secondary cursor-pointer">
                <input
                  type="radio"
                  name="primaryProvider"
                  value={key}
                  checked={primary === key}
                  disabled={disabled || !(providerEnabled[key] ?? false)}
                  onChange={() => setPrimary(key)}
                  className="w-3.5 h-3.5 accent-primary"
                  aria-label={`Set ${PROVIDER_LABELS[key]} as primary`}
                />
                Primary
              </label>
              {/* Mode selector */}
              <select
                value={providerMode[key] ?? 'TEST'}
                onChange={e => setProviderMode(prev => ({ ...prev, [key]: e.target.value as 'TEST' | 'LIVE' }))}
                disabled={disabled}
                className="border border-surface rounded px-1.5 py-0.5 text-xs bg-white ml-2"
                aria-label={`${PROVIDER_LABELS[key]} mode`}
              >
                <option value="TEST">Test</option>
                <option value="LIVE">Live</option>
              </select>
            </div>
          );
        })}
      </div>

      {/* Global options */}
      <div className="bg-white rounded-xl border border-surface p-4 mb-4">
        <h3 className="text-sm font-semibold text-ink-secondary mb-3">Global Options</h3>
        <label className="flex items-center gap-2 text-sm text-ink mb-3">
          <input type="checkbox" checked={testMode} onChange={e => setTestMode(e.target.checked)}
            className="w-4 h-4 accent-primary" aria-label="Test mode" />
          Test mode (sandbox / test keys)
        </label>

        <label className="block text-xs text-ink-secondary mb-1">Pochi la Biashara instructions</label>
        <textarea
          value={pochiInstructions}
          onChange={e => setPochiInstructions(e.target.value)}
          rows={3}
          className="w-full border border-surface rounded px-3 py-2 text-sm text-ink mb-3"
          placeholder="Custom instructions displayed to customers when paying via Pochi"
          aria-label="Pochi instructions"
        />

        <label className="block text-xs text-ink-secondary mb-1">
          Equity PayBill number <span className="text-muted">(leave blank until confirmed)</span>
        </label>
        <input
          type="text"
          value={equityPaybill}
          onChange={e => setEquityPaybill(e.target.value)}
          className="w-full border border-surface rounded px-3 py-2 text-sm text-ink"
          placeholder="PayBill number will be supplied later"
          aria-label="Equity PayBill number"
        />
      </div>

      {saveMsg && <p className={`text-sm mb-2 ${saveMsg.startsWith('Error') ? 'text-red-600' : 'text-green-700'}`}>{saveMsg}</p>}
      <button
        onClick={saveSettings}
        disabled={saving}
        className="bg-primary text-white text-sm px-4 py-2 rounded hover:bg-primary/90 disabled:opacity-50 mb-6">
        {saving ? 'Saving…' : 'Save Settings'}
      </button>

      {/* Write-only credentials */}
      <div className="bg-white rounded-xl border border-surface p-4">
        <h3 className="text-sm font-semibold text-ink-secondary mb-1">Provider Credentials</h3>
        <p className="text-xs text-muted mb-3">
          Credentials are stored encrypted server-side and are never displayed after saving.
          Submitting a form updates only the fields you fill in.
        </p>
        {credMsg && <p className={`text-sm mb-2 ${credMsg.startsWith('Error') ? 'text-red-600' : 'text-green-700'}`}>{credMsg}</p>}

        {/* Paystack */}
        <CredentialForm
          providerKey="PAYSTACK"
          label="Paystack"
          fields={[
            { key: 'secretKey', label: 'Secret Key (test)', placeholder: 'sk_test_…' },
            { key: 'liveSecretKey', label: 'Secret Key (live)', placeholder: 'sk_live_…' },
            { key: 'webhookSecret', label: 'Webhook Secret', placeholder: 'whsec_…' },
          ]}
          inputs={credentialInputs}
          setInputs={setCredentialInputs}
          onSave={saveCredentials}
        />

        {/* PayPal */}
        <CredentialForm
          providerKey="PAYPAL"
          label="PayPal"
          fields={[
            { key: 'clientId', label: 'Client ID', placeholder: 'AaB…' },
            { key: 'clientSecret', label: 'Client Secret', placeholder: '…' },
            { key: 'webhookId', label: 'Webhook ID', placeholder: '…' },
          ]}
          inputs={credentialInputs}
          setInputs={setCredentialInputs}
          onSave={saveCredentials}
        />
      </div>
    </div>
  );
}

interface CredentialFormProps {
  providerKey: string;
  label: string;
  fields: Array<{ key: string; label: string; placeholder: string }>;
  inputs: Record<string, Record<string, string>>;
  setInputs: React.Dispatch<React.SetStateAction<Record<string, Record<string, string>>>>;
  onSave: (providerKey: string) => Promise<void>;
}

function CredentialForm({ providerKey, label, fields, inputs, setInputs, onSave }: CredentialFormProps) {
  const [saving, setSaving] = useState(false);
  const vals = inputs[providerKey] ?? {};

  async function handleSave() {
    setSaving(true);
    await onSave(providerKey);
    setSaving(false);
  }

  return (
    <div className="mb-4 pb-4 border-b border-surface last:border-0 last:mb-0 last:pb-0">
      <p className="text-xs font-semibold text-ink mb-2">{label}</p>
      {fields.map(f => (
        <div key={f.key} className="mb-2">
          <label className="block text-xs text-ink-secondary mb-0.5">{f.label}</label>
          <input
            type="password"
            autoComplete="new-password"
            value={vals[f.key] ?? ''}
            onChange={e => setInputs(prev => ({
              ...prev,
              [providerKey]: { ...(prev[providerKey] ?? {}), [f.key]: e.target.value },
            }))}
            placeholder={f.placeholder}
            aria-label={`${label} ${f.label}`}
            className="w-full border border-surface rounded px-3 py-1.5 text-sm text-ink"
          />
        </div>
      ))}
      <button
        onClick={handleSave}
        disabled={saving}
        className="text-xs bg-ink text-white px-3 py-1 rounded hover:bg-ink/80 disabled:opacity-50">
        {saving ? 'Saving…' : `Update ${label} credentials`}
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------
type Tab = 'transactions' | 'failures' | 'reports' | 'settings';

export default function PaymentsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('transactions');
  const isSuperAdmin = user?.roles?.includes('SUPER_ADMIN') ?? false;

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'transactions', label: 'Transactions' },
    { key: 'failures', label: 'Failures' },
    { key: 'reports', label: 'Reports' },
    { key: 'settings', label: 'Settings' },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-1">Payments & Billing</h1>
      <p className="text-sm text-ink-secondary mb-6">
        Manage payment providers, transactions, and billing configuration.
      </p>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-surface mb-6">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={[
              'px-4 py-2 text-sm font-medium rounded-t transition-colors',
              tab === t.key
                ? 'bg-white border-t border-l border-r border-surface text-primary -mb-px'
                : 'text-ink-secondary hover:text-ink',
            ].join(' ')}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-surface p-6">
        {tab === 'transactions' && <TransactionsPanel />}
        {tab === 'failures' && <FailuresPanel />}
        {tab === 'reports' && <ReportsPanel />}
        {tab === 'settings' && <SettingsPanel isSuperAdmin={isSuperAdmin} />}
      </div>
    </div>
  );
}
