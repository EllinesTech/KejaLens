'use client';

import { Suspense, useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '../../../../../lib/auth-context';
import { getEnv } from '../../../../../lib/env';
import { Send, Lock, ArrowLeft } from 'lucide-react';

interface Message {
  id: string;
  senderId?: string | null;
  type: string;
  body: string;
  createdAt: string;
}

interface Employee {
  id: string;
  email: string;
  fullName?: string | null;
}

interface Conversation {
  id: string;
  channel: string;
  status: string;
  subject?: string | null;
  assignedTo?: { id: string; email: string } | null;
}

function AdminConversationThread() {
  const searchParams = useSearchParams();
  const conversationId = searchParams.get('id') ?? '';
  const { user } = useAuth();
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [replyText, setReplyText] = useState('');
  const [isNote, setIsNote] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastId, setLastId] = useState<string | null>(null);
  const [assigneeId, setAssigneeId] = useState('');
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
    fetch(`${apiBase}/admin/employees`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setEmployees(Array.isArray(data) ? data : (data.items ?? [])))
      .catch(() => setEmployees([]));
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchConversation, fetchMessages, apiBase]);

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

  async function assignTo() {
    if (!assigneeId || !conversationId) return;
    await fetch(`${apiBase}/conversations/${conversationId}/assign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ assignedToId: assigneeId }),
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

  return (
    <div className="p-6 flex flex-col h-full">
      <button
        onClick={() => router.push('/admin/communications')}
        className="flex items-center gap-1 text-sm text-brand-emerald hover:underline mb-4"
      >
        <ArrowLeft size={14} /> Back to Communications
      </button>

      <div className="bg-white rounded-xl border border-surface p-4 mb-4 flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-ink">{conversation?.subject ?? conversation?.channel ?? '—'}</p>
          <p className="text-xs text-muted">
            Status: {conversation?.status} · Assigned: {conversation?.assignedTo?.email ?? 'Unassigned'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className="text-sm border border-surface rounded-lg px-3 py-2 bg-brand-ivory focus:outline-none focus:ring-1 focus:ring-brand-emerald"
          >
            <option value="">Assign to…</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.fullName ?? e.email}</option>
            ))}
          </select>
          <button
            onClick={assignTo}
            disabled={!assigneeId}
            className="px-3 py-2 text-xs rounded-lg bg-brand-emerald text-white hover:bg-primary-hover disabled:opacity-50 transition-colors"
          >
            Assign
          </button>
          <button
            onClick={closeConversation}
            className="px-3 py-2 text-xs rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition-colors"
          >
            Close
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 min-h-0 max-h-[400px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}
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
            placeholder={isNote ? 'Write an internal note…' : 'Reply…'}
            rows={2}
            className="flex-1 text-sm border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand-emerald bg-brand-ivory resize-none"
            disabled={sending}
          />
          <button
            onClick={sendReply}
            disabled={!replyText.trim() || sending}
            aria-label="Send"
            className="w-9 h-9 self-end rounded-lg bg-brand-emerald hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminCommunicationThreadPage() {
  return (
    <Suspense fallback={<div className="p-6 text-muted">Loading…</div>}>
      <AdminConversationThread />
    </Suspense>
  );
}
