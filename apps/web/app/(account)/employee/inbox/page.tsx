'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../../../lib/auth-context';
import { getEnv } from '../../../../lib/env';

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
  unreadCount?: number;
  lastMessage?: string | null;
  updatedAt: string;
  assignedTo?: { id: string; email: string } | null;
}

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

function statusChip(status: string) {
  const styles: Record<string, string> = {
    OPEN: 'bg-green-100 text-green-800',
    ACTIVE: 'bg-blue-100 text-blue-800',
    NEEDS_HUMAN: 'bg-amber-100 text-amber-800',
    RESOLVED: 'bg-gray-100 text-gray-700',
    CLOSED: 'bg-red-100 text-red-700',
  };
  return styles[status] ?? 'bg-gray-100 text-gray-700';
}

export default function EmployeeInboxPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [claiming, setClaiming] = useState<string | null>(null);

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  const fetchConversations = useCallback(async () => {
    if (!user) return;
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await fetch(`${apiBase}/conversations?${params}`, { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setConversations(Array.isArray(data) ? data : (data.items ?? []));
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [user, apiBase, statusFilter]);

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 5000);
    return () => clearInterval(interval);
  }, [fetchConversations]);

  async function claimConversation(id: string) {
    if (!user || claiming) return;
    setClaiming(id);
    try {
      await fetch(`${apiBase}/conversations/${id}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ assignedToId: user.id }),
      });
      await fetchConversations();
    } catch {
      // silent
    } finally {
      setClaiming(null);
    }
  }

  const STATUS_TABS = ['ALL', 'OPEN', 'NEEDS_HUMAN', 'ACTIVE', 'RESOLVED', 'CLOSED'];

  return (
    <main className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-ink">Team Inbox</h1>
        <p className="text-sm text-muted mt-1">Shared inbox for support conversations</p>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 flex-wrap mb-5">
        {STATUS_TABS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={[
              'px-3 py-1.5 rounded-full text-xs font-medium transition-colors',
              statusFilter === s
                ? 'bg-brand-emerald text-white'
                : 'bg-white border border-surface text-ink-secondary hover:bg-surface',
            ].join(' ')}
          >
            {s === 'ALL' ? 'All' : s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-muted text-sm">Loading conversations…</p>
      ) : conversations.length === 0 ? (
        <div className="bg-white rounded-xl border border-surface p-10 text-center">
          <p className="text-muted">No conversations found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const unassigned = !conv.assignedTo;
            return (
              <div
                key={conv.id}
                className="bg-white rounded-xl border border-surface p-4 flex items-center gap-4 hover:shadow-sm transition-shadow"
              >
                <button
                  onClick={() => router.push(`/employee/inbox/thread?id=${conv.id}`)}
                  className="flex-1 text-left min-w-0"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-ink truncate">
                      {conv.subject ?? channelLabel(conv.channel)}
                    </span>
                    {(conv.unreadCount ?? 0) > 0 && (
                      <span className="shrink-0 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-brand-gold text-white text-xs font-bold">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusChip(conv.status)}`}>
                      {conv.status.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-muted">{channelLabel(conv.channel)}</span>
                    {conv.assignedTo && (
                      <span className="text-xs text-muted">· {conv.assignedTo.email}</span>
                    )}
                    <span className="text-xs text-muted ml-auto">
                      {new Date(conv.updatedAt).toLocaleDateString('en-KE')}
                    </span>
                  </div>
                </button>
                {unassigned && (
                  <button
                    onClick={() => claimConversation(conv.id)}
                    disabled={claiming === conv.id}
                    className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-lg bg-brand-emerald/10 text-brand-emerald hover:bg-brand-emerald hover:text-white transition-colors disabled:opacity-50"
                  >
                    {claiming === conv.id ? 'Claiming…' : 'Claim'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
