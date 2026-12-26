'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { getEnv } from '../../../lib/env';
import { Navbar } from '../../../components/layout/Navbar';
import { Footer } from '../../../components/layout/Footer';

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
  unreadCount?: number;
  updatedAt: string;
}

function channelLabel(channel: string): string {
  const map: Record<string, string> = {
    PLATFORM_CHAT: 'Messages',
    WEB_CHAT: 'Web Chat',
    PROPERTY_ENQUIRY: 'Enquiry',
    SUPPORT: 'Support',
    WHATSAPP: 'WhatsApp',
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

export default function MessagesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/messages');
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!user) return;
    const apiBase = (() => {
      try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
    })();
    fetch(`${apiBase}/conversations?limit=20`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setConversations(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setConversations([]))
      .finally(() => setLoading(false));
  }, [user]);

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-ink mb-6">My Messages</h1>
        {loading ? (
          <p className="text-muted">Loading…</p>
        ) : conversations.length === 0 ? (
          <p className="text-muted">No conversations yet.</p>
        ) : (
          <ul className="space-y-3">
            {conversations.map((conv) => (
              <li key={conv.id}>
                <Link
                  href={`/account/messages/thread?id=${conv.id}`}
                  className="flex items-center gap-4 border border-surface rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-ink truncate">
                        {conv.subject ?? channelLabel(conv.channel)}
                      </p>
                      {(conv.unreadCount ?? 0) > 0 && (
                        <span className="shrink-0 inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 rounded-full bg-brand-gold text-white text-xs font-bold">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor(conv.status)}`}>
                        {conv.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-muted">{channelLabel(conv.channel)}</span>
                    </div>
                  </div>
                  <span className="text-xs text-muted shrink-0">
                    {new Date(conv.updatedAt).toLocaleDateString('en-KE')}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
