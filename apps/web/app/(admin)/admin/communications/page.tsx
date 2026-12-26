'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getEnv } from '../../../../lib/env';

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
  unreadCount?: number;
  updatedAt: string;
  assignedTo?: { id: string; email: string } | null;
}

const CHANNELS = ['ALL', 'WEB_CHAT', 'PLATFORM_CHAT', 'WHATSAPP', 'PROPERTY_ENQUIRY', 'SUPPORT'];
const STATUSES = ['ALL', 'OPEN', 'ACTIVE', 'NEEDS_HUMAN', 'RESOLVED', 'CLOSED'];

function channelLabel(channel: string): string {
  const map: Record<string, string> = {
    WEB_CHAT: 'Web Chat',
    PLATFORM_CHAT: 'Platform',
    WHATSAPP: 'WhatsApp',
    PROPERTY_ENQUIRY: 'Enquiry',
    SUPPORT: 'Support',
  };
  return map[channel] ?? channel;
}

function statusColor(status: string): string {
  const map: Record<string, string> = {
    OPEN: 'bg-green-100 text-green-800',
    ACTIVE: 'bg-blue-100 text-blue-800',
    NEEDS_HUMAN: 'bg-amber-100 text-amber-800',
    RESOLVED: 'bg-gray-100 text-gray-700',
    CLOSED: 'bg-red-100 text-red-700',
  };
  return map[status] ?? 'bg-gray-100 text-gray-700';
}

export default function AdminCommunicationsPage() {
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  const fetchConversations = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (channelFilter !== 'ALL') params.set('channel', channelFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await fetch(`${apiBase}/conversations?${params}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setConversations(Array.isArray(data) ? data : (data.items ?? []));
      }
    } catch { /* silent */ } finally {
      setLoading(false);
    }
  }, [apiBase, channelFilter, statusFilter]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Communications</h1>
        <p className="text-sm text-muted mt-1">All conversations across channels</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-surface p-4 mb-5 flex flex-wrap gap-4 items-end">
        <div>
          <label className="text-xs font-medium text-muted block mb-1">Channel</label>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="text-sm border border-surface rounded-lg px-3 py-2 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'All Channels' : channelLabel(c)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-muted block mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-sm border border-surface rounded-lg px-3 py-2 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s === 'ALL' ? 'All Statuses' : s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <p className="text-muted text-sm">Loading…</p>
      ) : conversations.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface p-10 text-center">
          <p className="text-muted">No conversations found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-surface overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-surface">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-muted">Subject</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Channel</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Status</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Assigned</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Unread</th>
                <th className="text-left px-4 py-3 font-medium text-muted">Last Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface">
              {conversations.map((conv) => (
                <tr
                  key={conv.id}
                  onClick={() => router.push(`/admin/communications/thread?id=${conv.id}`)}
                  className="hover:bg-surface/50 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-medium text-ink truncate max-w-[200px]">
                    {conv.subject ?? channelLabel(conv.channel)}
                  </td>
                  <td className="px-4 py-3 text-muted">{channelLabel(conv.channel)}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(conv.status)}`}>
                      {conv.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{conv.assignedTo?.email ?? '—'}</td>
                  <td className="px-4 py-3">
                    {(conv.unreadCount ?? 0) > 0 ? (
                      <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-brand-gold text-white text-xs font-bold">
                        {conv.unreadCount}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {new Date(conv.updatedAt).toLocaleDateString('en-KE')}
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
