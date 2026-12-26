'use client';

import { useEffect, useState } from 'react';
import { getEnv } from '../../../../lib/env';

interface Employee {
  id: string;
  email: string;
  fullName?: string | null;
  role: string;
  status: string;
}

export default function AdminEmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFullName, setInviteFullName] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteResult, setInviteResult] = useState<{ success?: string; error?: string }>({});

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  useEffect(() => {
    fetch(`${apiBase}/admin/employees`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setEmployees(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setEmployees([]))
      .finally(() => setLoading(false));
  }, [apiBase]);

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviting(true);
    setInviteResult({});
    try {
      const res = await fetch(`${apiBase}/admin/employees/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: inviteEmail.trim(), fullName: inviteFullName.trim(), role: 'EMPLOYEE' }),
      });
      if (res.ok) {
        setInviteResult({ success: `Invitation sent to ${inviteEmail.trim()}` });
        setInviteEmail('');
        setInviteFullName('');
      } else {
        const err = await res.json().catch(() => ({}));
        setInviteResult({ error: err.message ?? 'Failed to send invitation.' });
      }
    } catch {
      setInviteResult({ error: 'Network error. Please try again.' });
    } finally {
      setInviting(false);
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">Employees</h1>
          <p className="text-sm text-muted mt-1">Team members with platform access</p>
        </div>
        <button
          onClick={() => { setShowInvite(!showInvite); setInviteResult({}); }}
          className="px-4 py-2 text-sm font-medium rounded-lg bg-brand-emerald text-white hover:bg-primary-hover transition-colors"
        >
          {showInvite ? 'Cancel' : 'Invite Employee'}
        </button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <div className="bg-white rounded-xl border border-surface p-6 mb-6">
          <h2 className="text-base font-semibold text-ink mb-4">Send Employee Invitation</h2>
          <form onSubmit={sendInvite} className="flex flex-col gap-4 max-w-sm">
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Full Name</label>
              <input
                type="text"
                value={inviteFullName}
                onChange={(e) => setInviteFullName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full text-sm border border-surface rounded-lg px-3 py-2 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted block mb-1">Email Address *</label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="jane@ellines.co.ke"
                required
                className="w-full text-sm border border-surface rounded-lg px-3 py-2 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
              />
            </div>
            {inviteResult.success && (
              <p className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">{inviteResult.success}</p>
            )}
            {inviteResult.error && (
              <p className="text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">{inviteResult.error}</p>
            )}
            <button
              type="submit"
              disabled={inviting || !inviteEmail.trim()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-brand-emerald text-white hover:bg-primary-hover disabled:opacity-50 transition-colors self-start"
            >
              {inviting ? 'Sending…' : 'Send Invitation'}
            </button>
          </form>
        </div>
      )}

      {/* Employee table */}
      {loading ? (
        <p className="text-muted text-sm">Loading…</p>
      ) : employees.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface p-10 text-center">
          <p className="text-muted">No employees found. Invite your first team member above.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-surface">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted">Name</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Email</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Role</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface">
              {employees.map((emp) => (
                <tr key={emp.id} className="hover:bg-surface/50 transition-colors">
                  <td className="px-4 py-3 font-medium text-ink">{emp.fullName ?? '—'}</td>
                  <td className="px-4 py-3 text-muted">{emp.email}</td>
                  <td className="px-4 py-3 text-muted">{emp.role}</td>
                  <td className="px-4 py-3">
                    <span className={[
                      'text-xs px-2 py-0.5 rounded-full font-medium',
                      emp.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-700',
                    ].join(' ')}>
                      {emp.status}
                    </span>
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
