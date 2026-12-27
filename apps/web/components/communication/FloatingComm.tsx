'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Phone,
  Mail,
  X,
  Send,
  Bot,
  UserCheck,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { getEnv } from '../../lib/env';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  body: string;
  createdAt: string;
}

type View = 'menu' | 'ellinea-chat' | 'human-pending';

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  let vid = localStorage.getItem('kl_visitor_id');
  if (!vid) {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      vid = crypto.randomUUID();
    } else {
      vid = Date.now().toString(36) + Math.random().toString(36).slice(2);
    }
    localStorage.setItem('kl_visitor_id', vid);
  }
  return vid;
}

export default function FloatingComm() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('menu');

  // Ellinea chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [lastMessageId, setLastMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const apiBase = (() => {
    try {
      return getEnv().NEXT_PUBLIC_API_URL;
    } catch {
      return 'http://localhost:4000/api/v1';
    }
  })();

  // Scroll to bottom of messages
  useEffect(() => {
    if (view === 'ellinea-chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, view]);

  // Poll for new messages when in ellinea-chat view
  useEffect(() => {
    if (view !== 'ellinea-chat' || !conversationId) return;

    const poll = async () => {
      try {
        const url = lastMessageId
          ? `${apiBase}/conversations/${conversationId}/messages?after=${lastMessageId}`
          : `${apiBase}/conversations/${conversationId}/messages`;
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        const items: ChatMessage[] = Array.isArray(data) ? data : (data.items ?? []);
        if (items.length > 0) {
          setMessages((prev) => {
            const existingIds = new Set(prev.map((m) => m.id));
            const newMsgs = items.filter((m) => !existingIds.has(m.id));
            return newMsgs.length > 0 ? [...prev, ...newMsgs] : prev;
          });
          setLastMessageId(items[items.length - 1].id);
        }
      } catch {
        // silent poll failure
      }
    };

    pollRef.current = setInterval(poll, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [view, conversationId, lastMessageId, apiBase]);

  // Clear poll when view changes away from chat
  useEffect(() => {
    if (view !== 'ellinea-chat') {
      if (pollRef.current) clearInterval(pollRef.current);
    }
  }, [view]);

  async function startEllineaChat() {
    setView('ellinea-chat');
    if (conversationId) return; // already started
    // Chat will be created on first message send
  }

  async function sendEllineaMessage() {
    if (!inputText.trim() || sending) return;
    const text = inputText.trim();
    setInputText('');
    setSending(true);

    const visitorId = getOrCreateVisitorId();

    // Optimistically add user message
    const tempId = 'tmp-' + Date.now();
    const userMsg: ChatMessage = {
      id: tempId,
      role: 'user',
      body: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user) {
        // JWT is in a cookie; credentials: 'include' handles it
      }

      const body: Record<string, unknown> = {
        message: text,
        visitorId,
      };
      if (conversationId) body.conversationId = conversationId;

      const res = await fetch(`${apiBase}/ellinea/chat`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(body),
      });

      if (res.ok) {
        const data = await res.json();
        // Update conversationId if returned
        if (data.conversationId && !conversationId) {
          setConversationId(data.conversationId);
        }
        // Replace temp user message and add AI response
        const aiReply: ChatMessage = {
          id: data.messageId ?? 'ai-' + Date.now(),
          role: 'assistant',
          body: data.text ?? data.reply ?? 'Ellinea is currently unavailable. Please contact us via WhatsApp or leave a message and we will get back to you.',
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          { ...userMsg, id: 'sent-' + Date.now() },
          aiReply,
        ]);
        if (data.messageId) setLastMessageId(data.messageId);
      } else {
        // Show fallback
        const fallback: ChatMessage = {
          id: 'fallback-' + Date.now(),
          role: 'system',
          body: 'Connecting you to a human… Please try again shortly or contact us via WhatsApp.',
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev.filter((m) => m.id !== tempId), userMsg, fallback]);
      }
    } catch {
      const fallback: ChatMessage = {
        id: 'fallback-' + Date.now(),
        role: 'system',
        body: 'Connecting you to a human… Please try again shortly or contact us via WhatsApp.',
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev.filter((m) => m.id !== tempId), userMsg, fallback]);
    } finally {
      setSending(false);
    }
  }

  async function requestHuman() {
    try {
      const visitorId = getOrCreateVisitorId();
      const res = await fetch(`${apiBase}/conversations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          channel: 'SUPPORT',
          subject: 'Web support request',
          visitorId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.id) setConversationId(data.id);
      }
    } catch {
      // fail silently
    }
    setView('human-pending');
  }

  function handleClose() {
    setOpen(false);
    setView('menu');
  }

  return (
    <>
      {/* FAB Button */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open support chat"
          className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] md:bottom-6 right-4 z-50 w-14 h-14 rounded-full bg-brand-emerald hover:bg-primary-hover text-white shadow-lg flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        >
          <MessageCircle size={24} />
        </button>
      )}

      {/* Expanded Panel */}
      {open && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] md:bottom-6 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] bg-brand-ivory rounded-2xl shadow-2xl border border-brand-gold/20 flex flex-col overflow-hidden max-h-[520px]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-brand-emerald text-white shrink-0">
            <div className="flex items-center gap-2">
              <MessageCircle size={18} />
              <span className="font-serif font-semibold text-sm">KejaLens Support</span>
            </div>
            <button
              onClick={handleClose}
              aria-label="Close support panel"
              className="p-1 rounded hover:bg-white/20 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Menu View */}
          {view === 'menu' && (
            <div className="flex flex-col py-2 overflow-y-auto">
              {/* WhatsApp */}
              <a
                href="https://wa.me/254748255466"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors group"
              >
                <span className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-green-600" aria-hidden="true">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-charcoal">WhatsApp</p>
                  <p className="text-xs text-muted">+254 748 255 466</p>
                </div>
                <ChevronRight size={14} className="text-muted group-hover:text-brand-emerald transition-colors" />
              </a>

              <div className="border-t border-surface mx-4" />

              {/* Call */}
              <a
                href="tel:+254748255466"
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors group"
              >
                <span className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <Phone size={16} className="text-blue-600" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-charcoal">Call Us</p>
                  <p className="text-xs text-muted">+254 748 255 466 · 0728 807 213</p>
                </div>
                <ChevronRight size={14} className="text-muted group-hover:text-brand-emerald transition-colors" />
              </a>

              <div className="border-t border-surface mx-4" />

              {/* Email */}
              <a
                href="mailto:kejalens@ellines.co.ke"
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors group"
              >
                <span className="w-9 h-9 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                  <Mail size={16} className="text-brand-gold" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-charcoal">Email</p>
                  <p className="text-xs text-muted truncate">kejalens@ellines.co.ke</p>
                </div>
                <ChevronRight size={14} className="text-muted group-hover:text-brand-emerald transition-colors" />
              </a>

              <div className="border-t border-surface mx-4" />

              {/* Chat with Ellinea */}
              <button
                onClick={startEllineaChat}
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors group w-full text-left"
              >
                <span className="w-9 h-9 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                  <Bot size={16} className="text-brand-emerald" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-charcoal">Chat with Ellinea</p>
                  <p className="text-xs text-muted">AI assistant, available 24/7</p>
                </div>
                <ChevronRight size={14} className="text-muted group-hover:text-brand-emerald transition-colors" />
              </button>

              <div className="border-t border-surface mx-4" />

              {/* Human representative */}
              <button
                onClick={requestHuman}
                className="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors group w-full text-left"
              >
                <span className="w-9 h-9 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
                  <UserCheck size={16} className="text-purple-600" />
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-brand-charcoal">Talk to a Person</p>
                  <p className="text-xs text-muted">We&apos;ll connect you to our team</p>
                </div>
                <ChevronRight size={14} className="text-muted group-hover:text-brand-emerald transition-colors" />
              </button>
            </div>
          )}

          {/* Ellinea Chat View */}
          {view === 'ellinea-chat' && (
            <div className="flex flex-col flex-1 overflow-hidden">
              {/* Back button */}
              <div className="px-4 py-2 border-b border-surface bg-white shrink-0">
                <button
                  onClick={() => setView('menu')}
                  className="text-xs text-brand-emerald hover:underline flex items-center gap-1"
                >
                  ← Back to options
                </button>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-0">
                {messages.length === 0 && (
                  <div className="text-center py-6">
                    <Bot size={28} className="mx-auto text-brand-emerald mb-2" />
                    <p className="text-sm text-muted">Hi! I&apos;m Ellinea, KejaLens&apos;s AI assistant.</p>
                    <p className="text-xs text-muted mt-1">How can I help you today?</p>
                  </div>
                )}
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={[
                        'max-w-[85%] rounded-xl px-3 py-2 text-sm',
                        msg.role === 'user'
                          ? 'bg-brand-emerald text-white rounded-br-sm'
                          : msg.role === 'system'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200 rounded-bl-sm'
                          : 'bg-surface text-brand-charcoal rounded-bl-sm',
                      ].join(' ')}
                    >
                      {msg.role === 'assistant' && (
                        <span className="text-xs font-medium text-brand-emerald block mb-0.5">Ellinea</span>
                      )}
                      {msg.body}
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start">
                    <div className="bg-surface rounded-xl px-3 py-2 text-sm text-muted animate-pulse">
                      Ellinea is typing…
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="shrink-0 border-t border-surface bg-white px-3 py-2 pb-[env(safe-area-inset-bottom)] flex gap-2">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendEllineaMessage(); }}}
                  placeholder="Type a message…"
                  className="flex-1 text-sm border border-surface rounded-lg px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand-emerald bg-brand-ivory"
                  disabled={sending}
                />
                <button
                  onClick={sendEllineaMessage}
                  disabled={!inputText.trim() || sending}
                  aria-label="Send message"
                  className="w-9 h-9 rounded-lg bg-brand-emerald hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors"
                >
                  <Send size={15} />
                </button>
              </div>
            </div>
          )}

          {/* Human Pending View */}
          {view === 'human-pending' && (
            <div className="flex flex-col items-center justify-center py-10 px-6 text-center flex-1">
              <UserCheck size={36} className="text-brand-emerald mb-3" />
              <p className="font-semibold text-brand-charcoal mb-1">Request received!</p>
              <p className="text-sm text-muted">
                A representative will be with you shortly. In the meantime, feel free to reach us
                via WhatsApp or call.
              </p>
              <button
                onClick={() => setView('menu')}
                className="mt-5 text-xs text-brand-emerald hover:underline"
              >
                ← Back to options
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
