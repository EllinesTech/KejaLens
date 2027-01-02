'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../../lib/auth-context';
import { apiFetch } from '../../../../lib/api-client';

interface Package {
  id: string;
  code: string;
  name: string;
  priceKes: string;
  currency: string;
  listingQuota: number;
  listingDurationDays: number;
  active: boolean;
  entitlements: string[];
}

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

export default function PackagesManagementPage() {
  const { user } = useAuth();
  const isSuperAdmin = user?.roles?.includes('SUPER_ADMIN') ?? false;
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<Package>>({});
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    apiJson('/subscriptions/packages')
      .then(d => setPackages(d as Package[]))
      .catch(e => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, []);

  function startEdit(pkg: Package) {
    setEditing(pkg.id);
    setDraft({
      priceKes: pkg.priceKes,
      currency: pkg.currency,
      listingDurationDays: pkg.listingDurationDays,
      active: pkg.active,
    });
    setSaveMsg(null);
  }

  function cancelEdit() {
    setEditing(null);
    setDraft({});
  }

  async function saveEdit(id: string) {
    setSaving(true);
    setSaveMsg(null);
    try {
      const payload: Record<string, unknown> = {};
      if (draft.priceKes !== undefined) payload.priceKes = parseFloat(draft.priceKes as string);
      if (draft.currency !== undefined) payload.currency = draft.currency;
      if (draft.listingDurationDays !== undefined) payload.listingDurationDays = Number(draft.listingDurationDays);
      if (draft.active !== undefined) payload.active = draft.active;

      await apiJson(`/admin/payments/packages/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      setPackages(prev => prev.map(p =>
        p.id === id
          ? {
              ...p,
              priceKes: draft.priceKes !== undefined ? String(draft.priceKes) : p.priceKes,
              currency: draft.currency ?? p.currency,
              listingDurationDays: draft.listingDurationDays ?? p.listingDurationDays,
              active: draft.active ?? p.active,
            }
          : p,
      ));
      setSaveMsg('Package updated.');
      setEditing(null);
      setDraft({});
    } catch (e) {
      setSaveMsg(`Error: ${(e as Error).message}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Packages</h1>
      <p className="text-sm text-ink-secondary mb-6">
        Configure listing and subscription packages. Price and duration changes apply to new purchases only.
      </p>

      {saveMsg && (
        <p className={`text-sm mb-4 ${saveMsg.startsWith('Error') ? 'text-red-600' : 'text-green-700'}`}>
          {saveMsg}
        </p>
      )}

      {error ? (
        <p className="text-red-600 text-sm">{error}</p>
      ) : loading ? (
        <p className="text-muted text-sm">Loading packages…</p>
      ) : packages.length === 0 ? (
        <p className="text-muted text-sm">No packages found.</p>
      ) : (
        <div className="space-y-4">
          {packages.map(pkg => (
            <div key={pkg.id} className="bg-white rounded-xl border border-surface p-5">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink">{pkg.name}</h2>
                  <p className="text-xs text-muted mt-0.5">{pkg.code}</p>
                </div>
                <span className={`text-xs font-medium px-2 py-0.5 rounded ${pkg.active ? 'bg-green-100 text-green-800' : 'bg-surface text-ink-secondary'}`}>
                  {pkg.active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {editing === pkg.id ? (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Price (KES)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.priceKes ?? ''}
                      onChange={e => setDraft(d => ({ ...d, priceKes: e.target.value }))}
                      className="w-full border border-surface rounded px-2 py-1.5 text-sm text-ink"
                      aria-label="Package price KES"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Currency</label>
                    <input
                      type="text"
                      maxLength={8}
                      value={draft.currency ?? ''}
                      onChange={e => setDraft(d => ({ ...d, currency: e.target.value }))}
                      className="w-full border border-surface rounded px-2 py-1.5 text-sm text-ink"
                      aria-label="Currency code"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-ink-secondary mb-1">Duration (days)</label>
                    <input
                      type="number"
                      min="1"
                      value={draft.listingDurationDays ?? ''}
                      onChange={e => setDraft(d => ({ ...d, listingDurationDays: parseInt(e.target.value, 10) }))}
                      className="w-full border border-surface rounded px-2 py-1.5 text-sm text-ink"
                      aria-label="Listing duration days"
                    />
                  </div>
                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.active ?? false}
                        onChange={e => setDraft(d => ({ ...d, active: e.target.checked }))}
                        className="w-4 h-4 accent-primary"
                        aria-label="Package active"
                      />
                      Active
                    </label>
                  </div>
                  <div className="col-span-2 flex gap-2 mt-1">
                    <button
                      onClick={() => saveEdit(pkg.id)}
                      disabled={saving}
                      className="bg-primary text-white text-sm px-3 py-1.5 rounded hover:bg-primary/90 disabled:opacity-50">
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button onClick={cancelEdit}
                      className="border border-surface text-sm px-3 py-1.5 rounded hover:bg-surface">
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-6 text-sm text-ink">
                  <span>
                    <span className="text-muted text-xs">Price: </span>
                    <span className="font-medium">{pkg.currency} {parseFloat(pkg.priceKes).toLocaleString('en-KE')}</span>
                  </span>
                  <span>
                    <span className="text-muted text-xs">Duration: </span>
                    <span className="font-medium">{pkg.listingDurationDays} days</span>
                  </span>
                  <span>
                    <span className="text-muted text-xs">Quota: </span>
                    <span className="font-medium">{pkg.listingQuota} listings</span>
                  </span>
                  <button
                    onClick={() => startEdit(pkg)}
                    disabled={!isSuperAdmin}
                    title={!isSuperAdmin ? 'Super Admin access required' : undefined}
                    className="ml-auto text-xs border border-surface px-3 py-1 rounded hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed">
                    Edit
                  </button>
                </div>
              )}

              {pkg.entitlements.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {pkg.entitlements.map(e => (
                    <span key={e} className="text-xs bg-primary/5 text-primary px-2 py-0.5 rounded">
                      {e}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
