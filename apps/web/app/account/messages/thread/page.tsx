'use client';

import { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../../lib/auth-context';
import { getEnv } from '../../../../lib/env';
import { Navbar } from '../../../../components/layout/Navbar';
import { Footer } from '../../../../components/layout/Footer';
import { Send, ArrowLeft } from 'lucide-react';

interface Message {
  id: string;
  senderId?: string | null;
  type: string;
  body: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
}

function ConversationThread() {
  const searchParams = useSearchParams();
  const conversationId = searchParams.get('id') ?? '';
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isLoading && !user) router.replace('/login?next=/account/messages');
  }, [user, isLoading, router]);

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversation = useCallback(async () => {
    if (!conversationId || !user) return;
    try {
      const res = await fetch(`${apiBase}/conversations/${conversationId}`, { credentials: 'include' });
      if (res.ok) setConversation(await res.json());
    } catch { /* silent */ }
  }, [conversationId, user, apiBase]);

  const markRead = useCallback(async () => {
    if (!conversationId || !user) return;
    try {
      await fetch(`${apiBase}/conversations/${conversationId}/read`, {
        method: 'POST',
        credentials: 'include',
      });
    } catch { /* silent */ }
  }, [conversationId, user, apiBase]);

  const fetchMessages = useCallback(async () => {
    if (!conversationId || !user) return;
    try {
      const url = lastId
        ? `${apiBase}/conversations/${conversationId}/messages?after=${lastId}`
        : `${apiBase}/conversations/${conversationId}/messages`;
      const res = await fetch(url, { credentials: 'include' });
      if (!res.ok) return;
      const data = await res.json();
      const items: Message[] = Array.isArray(data) ? data : (data.items ?? []);
      if (items.length > 0) {
        setMessages((prev) => {
          const ids = new Set(prev.map((m) => m.id));
          const newOnes = items.filter((m) => !ids.has(m.id));
          return newOnes.length > 0 ? [...prev, ...newOnes] : prev;
        });
        setLastId(items[items.length - 1].id);
      }
    } catch { /* silent */ }
  }, [conversationId, user, apiBase, lastId]);

  useEffect(() => {
    if (!user) return;
    fetchConversation();
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchConversation, fetchMessages, user]);

  // Mark the conversation as read once messages have loaded
  useEffect(() => {
    if (messages.length > 0) {
      markRead();
    }
  }, [messages.length, markRead]);

  async function sendReply() {
    if (!replyText.trim() || sending || !conversationId) return;
    setSending(true);
    const text = replyText.trim();
    setReplyText('');
    try {
      await fetch(`${apiBase}/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ body: text, type: 'TEXT' }),
      });
      await fetchMessages();
    } catch { /* silent */ } finally {
      setSending(false);
    }
  }

  async function requestHuman() {
    if (!conversationId) return;
    await fetch(`${apiBase}/conversations/${conversationId}/handover`, {
      method: 'POST',
      credentials: 'include',
    });
    fetchConversation();
  }

  if (isLoading || !user)
    return <div className="min-h-screen flex items-center justify-center">Loading…</div>;

  return (
    <>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <button
          onClick={() => router.push('/account/messages')}
          className="flex items-center gap-1 text-sm text-brand-emerald hover:underline mb-5"
        >
          <ArrowLeft size={14} /> Back to Messages
        </button>

        <div className="bg-white rounded-xl border border-surface p-4 mb-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-ink">{conversation?.subject ?? conversation?.channel ?? '—'}</p>
            <p className="text-xs text-muted">Status: {conversation?.status}</p>
          </div>
          <button
            onClick={requestHuman}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors shrink-0"
          >
            Request human
          </button>
        </div>

        <div className="space-y-3 mb-5 min-h-[100px]">
          {messages.map((msg) => {
            const isOwn = msg.senderId === user.id;
            const isAI = msg.type === 'AI_RESPONSE';
            return (
              <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={[
                    'max-w-[80%] px-3 py-2 text-sm rounded-xl',
                    isOwn
                      ? 'bg-brand-emerald/10 text-brand-charcoal rounded-br-sm'
                      : 'bg-surface text-brand-charcoal rounded-bl-sm',
                  ].join(' ')}
                >
                  {isAI && (
                    <span className="text-xs font-medium text-brand-emerald block mb-0.5">Ellinea</span>
                  )}
                  {msg.body}
                  <span className="text-xs text-muted block text-right mt-1">
                    {new Date(msg.createdAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="bg-white border border-surface rounded-xl p-3">
          <div className="flex gap-2">
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); }}}
              placeholder="Type a reply…"
              rows={2}
              className="flex-1 text-sm border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand-emerald bg-brand-ivory resize-none"
              disabled={sending}
            />
            <button
              onClick={sendReply}
              disabled={!replyText.trim() || sending}
              aria-label="Send reply"
              className="w-9 h-9 self-end rounded-lg bg-brand-emerald hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function AccountMessageThreadPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading…</div>}>
      <ConversationThread />
    </Suspense>
  );
}
