'use client';

import { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../../../lib/auth-context';
import { getEnv } from '../../../../../lib/env';
import { Send, Lock, ArrowLeft } from 'lucide-react';

interface Message {
  id: string;
  senderId?: string | null;
  senderVisitorId?: string | null;
  type: string;
  body: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
  assignedTo?: { id: string; email: string } | null;
}

function EmployeeConversationThread() {
  const searchParams = useSearchParams();
  const conversationId = searchParams.get('id') ?? '';
  const { user } = useAuth();
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [replyText, setReplyText] = useState('');
  const [isNote, setIsNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const apiBase = (() => {
    try { return getEnv().NEXT_PUBLIC_API_URL; } catch { return ''; }
  })();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchConversation = useCallback(async () => {
    if (!conversationId) return;
    try {
      const res = await fetch(`${apiBase}/conversations/${conversationId}`, { credentials: 'include' });
      if (res.ok) setConversation(await res.json());
    } catch { /* silent */ }
  }, [conversationId, apiBase]);

  const fetchMessages = useCallback(async () => {
    if (!conversationId) return;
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
  }, [conversationId, apiBase, lastId]);

  useEffect(() => {
    fetchConversation();
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchConversation, fetchMessages]);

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
        body: JSON.stringify({ body: text, type: isNote ? 'INTERNAL_NOTE' : 'TEXT' }),
      });
      await fetchMessages();
    } catch { /* silent */ } finally {
      setSending(false);
    }
  }

  async function assignToMe() {
    if (!user || !conversationId) return;
    await fetch(`${apiBase}/conversations/${conversationId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ assignedToId: user.id }),
    });
    fetchConversation();
  }

  async function requestHandover() {
    if (!conversationId) return;
    await fetch(`${apiBase}/conversations/${conversationId}/handover`, {
      method: 'POST',
      credentials: 'include',
    });
    fetchConversation();
  }

  async function closeConversation() {
    if (!conversationId) return;
    await fetch(`${apiBase}/conversations/${conversationId}/close`, {
      method: 'POST',
      credentials: 'include',
    });
    fetchConversation();
  }

  function messageBubbleStyle(msg: Message): string {
    if (msg.type === 'INTERNAL_NOTE') return 'bg-amber-50 border border-amber-200 text-amber-900 rounded-xl';
    if (msg.type === 'AI_RESPONSE') return 'bg-surface text-brand-charcoal rounded-xl rounded-bl-sm';
    if (msg.senderId === user?.id) return 'bg-brand-emerald/10 text-brand-charcoal rounded-xl rounded-br-sm';
    return 'bg-surface text-brand-charcoal rounded-xl rounded-bl-sm';
  }

  const isOwnMessage = (msg: Message) => msg.senderId === user?.id;

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-10rem)]">
      <button
        onClick={() => router.push('/employee/inbox')}
        className="flex items-center gap-1 text-sm text-brand-emerald hover:underline mb-4"
      >
        <ArrowLeft size={14} /> Back to Inbox
      </button>

      <div className="bg-white rounded-xl border border-surface p-4 mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="font-semibold text-ink">
            {conversation?.subject ?? conversation?.channel ?? '—'}
          </p>
          <p className="text-xs text-muted">
            Status: {conversation?.status} · Assigned: {conversation?.assignedTo?.email ?? 'Unassigned'}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap justify-end">
          <button
            onClick={assignToMe}
            className="px-3 py-1.5 text-xs rounded-lg bg-brand-emerald/10 text-brand-emerald hover:bg-brand-emerald hover:text-white transition-colors"
          >
            Assign to me
          </button>
          <button
            onClick={requestHandover}
            className="px-3 py-1.5 text-xs rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors"
          >
            Needs human
          </button>
          <button
            onClick={closeConversation}
            className="px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${isOwnMessage(msg) ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[80%] px-3 py-2 text-sm ${messageBubbleStyle(msg)}`}>
              {msg.type === 'INTERNAL_NOTE' && (
                <span className="flex items-center gap-1 text-xs font-medium text-amber-700 mb-1">
                  <Lock size={10} /> Internal Note
                </span>
              )}
              {msg.type === 'AI_RESPONSE' && (
                <span className="text-xs font-medium text-brand-emerald block mb-0.5">Ellinea</span>
              )}
              {msg.body}
              <span className="text-xs text-muted block text-right mt-1">
                {new Date(msg.createdAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white border border-surface rounded-xl p-3 shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isNote}
              onChange={(e) => setIsNote(e.target.checked)}
              className="accent-amber-500"
            />
            <Lock size={11} className={isNote ? 'text-amber-500' : 'text-muted'} />
            Internal Note
          </label>
        </div>
        <div className="flex gap-2">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); }}}
            placeholder={isNote ? 'Write an internal note…' : 'Reply to customer…'}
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
  );
}

export default function EmployeeInboxThreadPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading…</div>}>
      <EmployeeConversationThread />
    </Suspense>
  );
}
