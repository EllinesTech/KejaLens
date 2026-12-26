'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getEnv } from '../../../../../lib/env';
import { RowListSkeleton } from '../../../../../components/ui/Skeleton';
import { Button } from '../../../../../components/ui/Button';

function apiBase() {
  return getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
}

type BackupCategory = 'DATABASE' | 'MEDIA' | 'PRIVATE_DOCS' | 'CONFIG';
type BackupStatus = 'RUNNING' | 'SUCCESS' | 'FAILED';

interface BackupConfig {
  id: string;
  category: BackupCategory;
  enabled: boolean;
  cronExpression: string;
  retentionDays: number;
}

interface BackupRun {
  id: string;
  category: BackupCategory;
  status: BackupStatus;
  startedAt: string;
  finishedAt?: string;
  sizeBytes?: string;
  fileCount?: number;
  checksumSha256?: string;
  errorMessage?: string;
}

interface NotificationSettings {
  emailEnabled: boolean;
  emailAddress: string;
  notifyOnFailure: boolean;
  notifyOnSuccess: boolean;
}

const STATUS_BADGE: Record<BackupStatus, string> = {
  SUCCESS: 'bg-green-100 text-green-700',
  FAILED: 'bg-red-100 text-red-700',
  RUNNING: 'bg-amber-100 text-amber-700',
};

const CATEGORY_LABELS: Record<BackupCategory, string> = {
  DATABASE: 'Database',
  MEDIA: 'Property Media',
  PRIVATE_DOCS: 'Private Docs',
  CONFIG: 'Config',
};

function formatBytes(bytes?: string | null): string {
  if (!bytes) return '—';
  const n = Number(bytes);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

export default function BackupRecoveryPage() {
  const [configs, setConfigs] = useState<BackupConfig[]>([]);
  const [dbRuns, setDbRuns] = useState<BackupRun[]>([]);
  const [mediaRuns, setMediaRuns] = useState<BackupRun[]>([]);
  const [privateRuns, setPrivateRuns] = useState<BackupRun[]>([]);
  const [notifSettings, setNotifSettings] = useState<NotificationSettings>({
    emailEnabled: false,
    emailAddress: '',
    notifyOnFailure: true,
    notifyOnSuccess: false,
  });
  const [loading, setLoading] = useState(true);
  const [triggerPending, setTriggerPending] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [fileTab, setFileTab] = useState<'MEDIA' | 'PRIVATE_DOCS'>('MEDIA');

  // Restore flow state
  const [selectedRunId, setSelectedRunId] = useState('');
  const [restoreToken, setRestoreToken] = useState('');
  const [restoreReport, setRestoreReport] = useState<string>('');
  const [secondAdminId, setSecondAdminId] = useState('');
  const [secondToken, setSecondToken] = useState('');
  const [approvalMsg, setApprovalMsg] = useState('');

  const showToast = (msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cfgRes, dbRes, mediaRes, privateRes, notifRes] = await Promise.all([
        fetch(`${apiBase()}/admin/backup/config`, { credentials: 'include' }),
        fetch(`${apiBase()}/admin/backup/runs?category=DATABASE&page=1`, { credentials: 'include' }),
        fetch(`${apiBase()}/admin/backup/runs?category=MEDIA&page=1`, { credentials: 'include' }),
        fetch(`${apiBase()}/admin/backup/runs?category=PRIVATE_DOCS&page=1`, { credentials: 'include' }),
        fetch(`${apiBase()}/admin/backup/notifications`, { credentials: 'include' }),
      ]);
      if (cfgRes.ok) setConfigs(await cfgRes.json() as BackupConfig[]);
      if (dbRes.ok) { const d = await dbRes.json() as { items: BackupRun[] }; setDbRuns(d.items ?? []); }
      if (mediaRes.ok) { const d = await mediaRes.json() as { items: BackupRun[] }; setMediaRuns(d.items ?? []); }
      if (privateRes.ok) { const d = await privateRes.json() as { items: BackupRun[] }; setPrivateRuns(d.items ?? []); }
      if (notifRes.ok) setNotifSettings(await notifRes.json() as NotificationSettings);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadAll(); }, [loadAll]);

  const toggleCategory = async (category: BackupCategory, enabled: boolean) => {
    await fetch(`${apiBase()}/admin/backup/config`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category, enabled }),
    });
    setConfigs((prev) =>
      prev.map((c) => (c.category === category ? { ...c, enabled } : c)),
    );
  };

  const triggerBackup = async (category: string) => {
    setTriggerPending(category);
    try {
      const res = await fetch(`${apiBase()}/admin/backup/trigger`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category }),
      });
      if (res.ok) {
        showToast(`${category === 'ALL' ? 'All backups' : CATEGORY_LABELS[category as BackupCategory] ?? category} started`, true);
      } else {
        showToast('Failed to trigger backup', false);
      }
    } finally {
      setTriggerPending(null);
    }
  };

  const verifyRun = async (runId: string) => {
    const res = await fetch(`${apiBase()}/admin/backup/runs/${runId}/verify`, {
      method: 'POST',
      credentials: 'include',
    });
    if (res.ok) {
      const d = await res.json() as { integrityOk: boolean };
      showToast(d.integrityOk ? 'Integrity OK ✓' : 'Integrity check FAILED', d.integrityOk);
    }
  };

  const downloadManifest = (runId: string) => {
    const url = `${apiBase()}/admin/backup/runs/${runId}/manifest`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `manifest_${runId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const saveNotifSettings = async () => {
    const res = await fetch(`${apiBase()}/admin/backup/notifications`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notifSettings),
    });
    showToast(res.ok ? 'Notification settings saved' : 'Save failed', res.ok);
  };

  const requestRestoreToken = async () => {
    if (!selectedRunId) return;
    const res = await fetch(`${apiBase()}/admin/backup/restore/token`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: selectedRunId }),
    });
    if (res.ok) {
      const d = await res.json() as { token: string };
      setRestoreToken(d.token);
      showToast('Token generated — copy it now (expires in 15 min)', true);
    } else {
      showToast('Failed to generate token', false);
    }
  };

  const confirmRestoreToStaging = async () => {
    if (!selectedRunId || !restoreToken) return;
    const res = await fetch(`${apiBase()}/admin/backup/restore/initiate`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: selectedRunId, confirmationToken: restoreToken }),
    });
    if (res.ok) {
      const d = await res.json() as { nextSteps: string };
      setRestoreReport(d.nextSteps);
    } else {
      const d = await res.json() as { message?: string };
      showToast(d.message ?? 'Restore initiation failed', false);
    }
  };

  const approveProductionRestore = async () => {
    if (!selectedRunId || !secondAdminId || !secondToken) return;
    const res = await fetch(`${apiBase()}/admin/backup/restore/approve-production`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ runId: selectedRunId, secondAdminId, secondToken }),
    });
    if (res.ok) {
      const d = await res.json() as { message: string };
      setApprovalMsg(d.message);
    } else {
      showToast('Production restore approval failed', false);
    }
  };

  const lastSuccess = (runs: BackupRun[]) =>
    runs.find((r) => r.status === 'SUCCESS')?.startedAt;

  const failedRuns = [...dbRuns, ...mediaRuns, ...privateRuns].filter(
    (r) => r.status === 'FAILED',
  );

  const fileRuns = fileTab === 'MEDIA' ? mediaRuns : privateRuns;

  if (loading) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-semibold mb-6">Backup &amp; Recovery</h1>
        <RowListSkeleton count={6} />
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 max-w-5xl">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg shadow-lg text-sm font-medium ${
            toast.ok ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}

      <h1 className="text-2xl font-semibold">Backup &amp; Recovery</h1>

      {/* Connection & Toggle panel */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Google Drive Connection</h2>
        <p className="text-sm text-ink-secondary">
          Connected Google account:{' '}
          <span className="font-medium text-ink">kejalens@gmail.com</span>
        </p>
        <div className="space-y-3">
          {(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG'] as BackupCategory[]).map((cat) => {
            const cfg = configs.find((c) => c.category === cat);
            return (
              <div key={cat} className="flex items-center justify-between">
                <span className="text-sm font-medium">{CATEGORY_LABELS[cat]} backups</span>
                <button
                  onClick={() => void toggleCategory(cat, !(cfg?.enabled ?? true))}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    (cfg?.enabled ?? true) ? 'bg-primary' : 'bg-muted'
                  }`}
                  aria-label={`Toggle ${CATEGORY_LABELS[cat]} backups`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform ${
                      (cfg?.enabled ?? true) ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Schedule & Retention */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Schedule &amp; Retention</h2>
        {(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG'] as BackupCategory[]).map((cat) => {
          const cfg = configs.find((c) => c.category === cat);
          return (
            <div key={cat} className="grid grid-cols-3 gap-4 items-end border-b border-border pb-4 last:border-0 last:pb-0">
              <div>
                <p className="text-xs text-ink-secondary uppercase tracking-wider mb-1">{CATEGORY_LABELS[cat]}</p>
              </div>
              <div>
                <label className="text-xs text-ink-secondary block mb-1">Cron expression</label>
                <input
                  className="text-sm border border-border rounded px-2 py-1 w-full"
                  defaultValue={cfg?.cronExpression ?? '0 2 * * *'}
                  title="Cron expression (e.g. 0 2 * * * = daily at 02:00 UTC)"
                  onBlur={(e) => {
                    void fetch(`${apiBase()}/admin/backup/config`, {
                      method: 'PATCH',
                      credentials: 'include',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ category: cat, cronExpression: e.target.value }),
                    });
                  }}
                />
              </div>
              <div>
                <label className="text-xs text-ink-secondary block mb-1">Retention (days)</label>
                <input
                  type="number"
                  className="text-sm border border-border rounded px-2 py-1 w-full"
                  defaultValue={cfg?.retentionDays ?? 30}
                  min={1}
                  onBlur={(e) => {
                    void fetch(`${apiBase()}/admin/backup/config`, {
                      method: 'PATCH',
                      credentials: 'include',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ category: cat, retentionDays: parseInt(e.target.value, 10) }),
                    });
                  }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Manual Backup */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Manual Backup</h2>
        <div className="flex flex-wrap gap-3">
          {(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG'] as BackupCategory[]).map((cat) => (
            <Button
              key={cat}
              variant="secondary"
              size="sm"
              disabled={triggerPending !== null}
              onClick={() => void triggerBackup(cat)}
            >
              {triggerPending === cat ? 'Starting…' : `Backup ${CATEGORY_LABELS[cat]}`}
            </Button>
          ))}
          <Button
            variant="primary"
            size="sm"
            disabled={triggerPending !== null}
            onClick={() => void triggerBackup('ALL')}
          >
            {triggerPending === 'ALL' ? 'Starting…' : 'Backup All'}
          </Button>
        </div>
      </section>

      {/* Last Successful Backup summary */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(['DATABASE', 'MEDIA', 'PRIVATE_DOCS', 'CONFIG'] as BackupCategory[]).map((cat) => {
          const runs =
            cat === 'DATABASE' ? dbRuns : cat === 'MEDIA' ? mediaRuns : cat === 'PRIVATE_DOCS' ? privateRuns : [];
          const ts = lastSuccess(runs);
          return (
            <div key={cat} className="bg-white rounded-xl border border-border p-4">
              <p className="text-xs text-ink-secondary uppercase tracking-wider mb-1">{CATEGORY_LABELS[cat]}</p>
              <p className="text-sm font-medium">{ts ? new Date(ts).toLocaleString() : 'Never'}</p>
            </div>
          );
        })}
      </section>

      {/* Database Backup History */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Database Backup History</h2>
        {dbRuns.length === 0 ? (
          <p className="text-sm text-ink-secondary">No database backups yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-secondary uppercase tracking-wider border-b border-border">
                <th className="pb-2 pr-4">Timestamp</th>
                <th className="pb-2 pr-4">Size</th>
                <th className="pb-2 pr-4">Status</th>
                <th className="pb-2 pr-4">Integrity</th>
                <th className="pb-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dbRuns.map((run) => (
                <tr key={run.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4">{new Date(run.startedAt).toLocaleString()}</td>
                  <td className="py-2 pr-4">{formatBytes(run.sizeBytes)}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[run.status]}`}>
                      {run.status}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-xs text-ink-secondary">
                    {run.checksumSha256 ? run.checksumSha256.slice(0, 12) + '…' : '—'}
                  </td>
                  <td className="py-2 flex gap-2">
                    <button
                      className="text-xs text-primary hover:underline"
                      onClick={() => void verifyRun(run.id)}
                    >
                      Verify
                    </button>
                    <button
                      className="text-xs text-primary hover:underline"
                      onClick={() => downloadManifest(run.id)}
                    >
                      Manifest
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* File Backup History */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="text-lg font-semibold">File Backup History</h2>
          <div className="flex gap-2">
            {(['MEDIA', 'PRIVATE_DOCS'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFileTab(tab)}
                className={`text-sm px-3 py-1 ${
                  fileTab === tab
                    ? 'border-b-2 border-primary text-primary font-medium'
                    : 'text-ink-secondary'
                }`}
              >
                {CATEGORY_LABELS[tab]}
              </button>
            ))}
          </div>
        </div>
        {fileRuns.length === 0 ? (
          <p className="text-sm text-ink-secondary">No {CATEGORY_LABELS[fileTab].toLowerCase()} backups yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-secondary uppercase tracking-wider border-b border-border">
                <th className="pb-2 pr-4">Timestamp</th>
                <th className="pb-2 pr-4">Category</th>
                <th className="pb-2 pr-4">Files</th>
                <th className="pb-2 pr-4">Size</th>
                <th className="pb-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {fileRuns.map((run) => (
                <tr key={run.id} className="border-b border-border last:border-0">
                  <td className="py-2 pr-4">{new Date(run.startedAt).toLocaleString()}</td>
                  <td className="py-2 pr-4">{CATEGORY_LABELS[run.category]}</td>
                  <td className="py-2 pr-4">{run.fileCount ?? '—'}</td>
                  <td className="py-2 pr-4">{formatBytes(run.sizeBytes)}</td>
                  <td className="py-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[run.status]}`}>
                      {run.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Failed Backup Attempts */}
      {failedRuns.length > 0 && (
        <section className="bg-white rounded-xl border border-red-200 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-red-700">Failed Backup Attempts</h2>
          {failedRuns.map((run) => (
            <div key={run.id} className="text-sm border-b border-border pb-2 last:border-0 last:pb-0">
              <span className="font-medium">{new Date(run.startedAt).toLocaleString()}</span>
              {' · '}
              <span className="text-ink-secondary">{CATEGORY_LABELS[run.category]}</span>
              {run.errorMessage && (
                <p className="text-red-600 mt-0.5">{run.errorMessage.slice(0, 120)}{run.errorMessage.length > 120 ? '…' : ''}</p>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Notification Settings */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-4">
        <h2 className="text-lg font-semibold">Backup Notifications</h2>
        <div className="space-y-3">
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={notifSettings.notifyOnFailure}
              onChange={(e) => setNotifSettings((s) => ({ ...s, notifyOnFailure: e.target.checked }))}
            />
            Notify on backup failure
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={notifSettings.notifyOnSuccess}
              onChange={(e) => setNotifSettings((s) => ({ ...s, notifyOnSuccess: e.target.checked }))}
            />
            Notify on backup success
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={notifSettings.emailEnabled}
              onChange={(e) => setNotifSettings((s) => ({ ...s, emailEnabled: e.target.checked }))}
            />
            Send email notifications
          </label>
          {notifSettings.emailEnabled && (
            <input
              type="email"
              className="text-sm border border-border rounded px-3 py-1.5 w-full max-w-sm"
              placeholder="Notification email address"
              value={notifSettings.emailAddress}
              onChange={(e) => setNotifSettings((s) => ({ ...s, emailAddress: e.target.value }))}
            />
          )}
          <Button size="sm" variant="secondary" onClick={() => void saveNotifSettings()}>
            Save Notification Settings
          </Button>
        </div>
      </section>

      {/* Restore Panel */}
      <section className="bg-white rounded-xl border border-border p-6 space-y-6">
        <h2 className="text-lg font-semibold">Restoration</h2>
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 text-sm text-amber-800">
          ⚠️ Restoration overwrites data. All steps are logged and require multi-step confirmation.
        </div>

        {/* Step 1: Select run */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Step 1 — Select a database backup</p>
          <select
            className="text-sm border border-border rounded px-3 py-1.5 w-full max-w-sm"
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
          >
            <option value="">— Select backup run —</option>
            {dbRuns
              .filter((r) => r.status === 'SUCCESS')
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {new Date(r.startedAt).toLocaleString()} · {formatBytes(r.sizeBytes)}
                </option>
              ))}
          </select>
        </div>

        {/* Step 2: Request token */}
        <div className="space-y-2">
          <p className="text-sm font-medium">Step 2 — Request restore token</p>
          <div className="flex gap-2 items-center">
            <Button
              size="sm"
              variant="secondary"
              disabled={!selectedRunId}
              onClick={() => void requestRestoreToken()}
            >
              Request Restore Token
            </Button>
            {restoreToken && (
              <input
                readOnly
                className="text-xs font-mono border border-border rounded px-2 py-1 w-64 bg-surface"
                value={restoreToken}
              />
            )}
          </div>
        </div>

        {/* Step 3: Confirm restore to staging */}
        {restoreToken && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Step 3 — Confirm restore to staging</p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void confirmRestoreToStaging()}
            >
              Confirm Restore to Staging
            </Button>
            {restoreReport && (
              <pre className="text-xs bg-surface border border-border rounded p-3 whitespace-pre-wrap mt-2">
                {restoreReport}
              </pre>
            )}
          </div>
        )}

        {/* Step 4: Approve production restore */}
        <div className="border border-red-200 rounded-xl p-4 space-y-3">
          <p className="text-sm font-semibold text-red-700">Step 4 — Approve production restore (requires two SUPER_ADMINs)</p>
          <div className="space-y-2">
            <input
              className="text-sm border border-border rounded px-3 py-1.5 w-full max-w-sm"
              placeholder="Second admin user ID"
              value={secondAdminId}
              onChange={(e) => setSecondAdminId(e.target.value)}
            />
            <input
              className="text-sm border border-border rounded px-3 py-1.5 w-full max-w-sm"
              placeholder="Second admin token"
              value={secondToken}
              onChange={(e) => setSecondToken(e.target.value)}
            />
            <Button
              size="sm"
              variant="danger"
              disabled={!selectedRunId || !secondAdminId || !secondToken}
              onClick={() => void approveProductionRestore()}
            >
              Approve Production Restore
            </Button>
          </div>
          {approvalMsg && (
            <p className="text-sm text-green-700 font-medium">{approvalMsg}</p>
          )}
        </div>
      </section>
    </div>
  );
}
