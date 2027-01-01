'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import { X, Minus, Send, UserCheck } from 'lucide-react';
import { EllineaMessageBubble } from './EllineaMessageBubble';
import type { ChatMessage } from './EllineaMessageBubble';
import { EllineaTypingIndicator } from './EllineaTypingIndicator';
import { EllineaQuickActions } from './EllineaQuickActions';
import { EllineaContactOptions } from './EllineaContactOptions';

const OPENING_MESSAGE: ChatMessage = {
  id: 'ellinea-opening',
  role: 'assistant',
  body: 'Hello! Welcome to KejaLens. 👋\n\nI\'m Ellinea, your AI property assistant. Whether you\'re looking to rent, buy, sell, list a property or simply need help, I\'m here to make things easier.\n\nWhat can I help you find today?',
  createdAt: new Date().toISOString(),
};


interface Props {
  isOpen: boolean;
  onMinimise: () => void;
  onClose: () => void;
  apiBase: string;
}

// Session-scoped persistence of the active Ellinea thread. The server owns the
// conversation and the kl_visitor cookie owns its identity; the client keeps
// only the conversation id (and the rendered transcript) so a reload resumes
// the same thread instead of orphaning a pending handoff. A stale id is
// harmless: the server ownership gate answers 404 and the window falls back to
// a fresh conversation.
const STORAGE_KEY_CONVERSATION = 'ellinea.conversationId';
const STORAGE_KEY_MESSAGES = 'ellinea.messages';

function clearStoredConversation() {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY_CONVERSATION);
    window.sessionStorage.removeItem(STORAGE_KEY_MESSAGES);
  } catch {
    // storage unavailable — nothing to clear
  }
}

function readStoredConversation(): { conversationId: string | null; messages: ChatMessage[] } {
  if (typeof window === 'undefined') return { conversationId: null, messages: [] };
  try {
    const conversationId = window.sessionStorage.getItem(STORAGE_KEY_CONVERSATION);
    if (!conversationId) return { conversationId: null, messages: [] };
    const raw = window.sessionStorage.getItem(STORAGE_KEY_MESSAGES);
    if (!raw) return { conversationId, messages: [] };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return { conversationId, messages: [] };
    const messages = parsed.filter(
      (m): m is ChatMessage =>
        typeof m === 'object' &&
        m !== null &&
        typeof (m as ChatMessage).id === 'string' &&
        typeof (m as ChatMessage).body === 'string',
    );
    return { conversationId, messages };
  } catch {
    return { conversationId: null, messages: [] };
  }
}

export function EllineaChatWindow({ isOpen, onMinimise, onClose, apiBase }: Props) {
  const stored = useRef(readStoredConversation()).current;
  const [messages, setMessages] = useState<ChatMessage[]>(
    stored.messages.length > 0 ? stored.messages : [OPENING_MESSAGE],
  );
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(stored.conversationId);
  const [hasUserMessage, setHasUserMessage] = useState(
    stored.messages.some((m) => m.role === 'user'),
  );
  const [handoffState, setHandoffState] = useState<'idle' | 'pending' | 'done' | 'failed'>('idle');
  const [handoffAssigned, setHandoffAssigned] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Persist the active thread so a reload resumes it instead of starting over.
  useEffect(() => {
    if (!conversationId || !hasUserMessage) return;
    try {
      window.sessionStorage.setItem(STORAGE_KEY_CONVERSATION, conversationId);
      window.sessionStorage.setItem(STORAGE_KEY_MESSAGES, JSON.stringify(messages));
    } catch {
      // storage unavailable — the server-side thread still continues
    }
  }, [conversationId, hasUserMessage, messages]);

  // Auto-scroll to bottom when new messages arrive, but only if near bottom
  useEffect(() => {
    if (!isOpen) return;
    const el = messagesEndRef.current;
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, sending, isOpen]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || sending) return;
      const trimmed = text.trim();
      setInputText('');
      setSending(true);
      setHasUserMessage(true);

      const tempId = 'tmp-' + Date.now();

      const userMsg: ChatMessage = {
        id: tempId,
        role: 'user',
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      try {
        const bodyPayload: Record<string, unknown> = {
          message: trimmed,
        };
        if (conversationId) bodyPayload.conversationId = conversationId;

        const postChat = (payload: Record<string, unknown>) =>
          fetch(`${apiBase}/ellinea/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(payload),
          });

        let res = await postChat(bodyPayload);

        if (!res.ok && res.status === 404 && conversationId) {
          // The persisted conversation no longer belongs to this visitor (for
          // example the visitor cookie expired): drop the stored thread and
          // retry once against a fresh conversation.
          clearStoredConversation();
          setConversationId(null);
          res = await postChat({ message: trimmed });
        }

        if (res.ok) {
          const data = await res.json();
          if (data.conversationId && conversationId !== data.conversationId) {
            setConversationId(data.conversationId);
          }
          const aiReply: ChatMessage = {
            id: 'ai-' + Date.now(),
            role: 'assistant',
            body: data.reply ?? data.text ?? 'Ellinea is currently unavailable. Please try again or use one of the contact options below.',
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== tempId),
            { ...userMsg, id: 'sent-' + Date.now() },
            aiReply,
          ]);
          if (data.handoffTriggered) {
            setHandoffAssigned(data.handoffAssigned === true);
            setHandoffState('done');
          }
        } else {
          const fallback: ChatMessage = {
            id: 'ai-' + Date.now(),
            role: 'assistant',
            body: "I'm having a little trouble right now — please try again in a moment, or use one of the contact options below to reach our team directly.",
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== tempId),
            { ...userMsg, id: 'sent-' + Date.now() },
            fallback,
          ]);
        }
      } catch {
        const fallback: ChatMessage = {
          id: 'ai-' + Date.now(),
          role: 'assistant',
          body: navigator.onLine
            ? "I'm not able to connect right now. Please try again in a moment, or reach us directly using the contact options below."
            : "It looks like you're offline. Please check your connection and try again.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [
          ...prev.filter((m) => m.id !== tempId),
          { ...userMsg, id: 'sent-' + Date.now() },
          fallback,
        ]);
      } finally {
        setSending(false);
      }
    },
    [sending, conversationId, apiBase],
  );

  async function handleHandoff() {
    if ((handoffState !== 'idle' && handoffState !== 'failed') || !conversationId) {
      if (!conversationId) {
        // No conversation started yet — add a system message
        const msg: ChatMessage = {
          id: 'sys-' + Date.now(),
          role: 'system',
          body: "Please send a message first so I know how to help, then I'll connect you to our team.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, msg]);
        return;
      }
      return;
    }
    setHandoffState('pending');

    try {
      const res = await fetch(`${apiBase}/ellinea/handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ conversationId }),
      });

      if (res.ok) {
        const data = await res.json();
        const confirmMsg: ChatMessage = {
          id: 'handoff-' + Date.now(),
          role: 'system',
          body: data.assigned
            ? "You've been connected to a member of our support team. They have your full conversation and will follow up shortly in this chat."
            : "Our team isn't available right now. We've noted your request and a team member will follow up as soon as possible. You can also reach us through the contact options below.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, confirmMsg]);
        setHandoffAssigned(data.assigned === true);
        setHandoffState('done');
      } else {
        setHandoffState('failed');
        const errMsg: ChatMessage = {
          id: 'handoff-err-' + Date.now(),
          role: 'system',
          body: "We couldn't process your request right now. Please try again or use the contact options below.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errMsg]);
      }
    } catch {
      setHandoffState('failed');
      const errMsg: ChatMessage = {
        id: 'handoff-err-' + Date.now(),
        role: 'assistant',
        body: navigator.onLine
          ? "I'm not able to connect right now. Please try again, or reach our team directly using the contact options below."
          : "It looks like you're offline. Please check your connection and try again.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(inputText);
    }
  }

  const handoffLabel =
    handoffState === 'pending'
      ? 'Connecting…'
      : handoffState === 'done'
      ? handoffAssigned
        ? 'Connected'
        : 'Request sent'
      : 'Talk to a person';

  return (
    <div
      className={[
        // On mobile: full-width, anchored above cookie banner. At md+: fixed width, 6px from bottom.
        'fixed bottom-[calc(env(safe-area-inset-bottom)+5rem)] md:bottom-6 right-0 md:right-4 z-[55]',
        'w-full md:w-96',
        'bg-white md:rounded-2xl shadow-[0_8px_40px_rgba(8,122,63,0.18)] border-t md:border border-brand-gold/20',
        'flex flex-col overflow-hidden',
        'max-h-[calc(100dvh-6rem)] md:max-h-[min(600px,calc(100dvh-7rem))]',
        isOpen ? 'flex' : 'hidden',
      ].join(' ')}
      role="dialog"
      aria-label="Ellinea AI Property Assistant chat"
      aria-modal="false"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-brand-emerald text-white shrink-0">
        <div className="flex items-center gap-3">
          {/* Avatar — KejaLens logo */}
          <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-brand-gold/40 shrink-0 bg-white">
            <Image
              src="/images/ellinea-avatar.png"
              alt="KejaLens"
              width={36}
              height={36}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-serif font-semibold text-sm leading-tight">Ellinea</span>
              <span className="text-[9px] bg-white/20 text-white/90 rounded-full px-1.5 py-0.5 font-medium uppercase tracking-wide">
                AI
              </span>
            </div>
            <span className="text-[10px] text-white/80 leading-tight">
              KejaLens AI Property Assistant
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onMinimise}
            aria-label="Minimise chat"
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            <Minus size={14} />
          </button>
          <button
            onClick={onClose}
            aria-label="Close chat"
            className="p-1.5 rounded-lg hover:bg-white/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Message list */}
      <div
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-0 bg-brand-ivory/40"
        role="log"
        aria-live="polite"
        aria-label="Conversation messages"
      >
        {messages.map((msg) => (
          <EllineaMessageBubble key={msg.id} message={msg} />
        ))}
        {sending && <EllineaTypingIndicator />}
        <div ref={messagesEndRef} aria-hidden="true" />
      </div>

      {/* Quick actions (shown before first user message) */}
      <EllineaQuickActions
        visible={!hasUserMessage && !sending}
        onSelect={(text) => sendMessage(text)}
      />

      {/* Input area */}
      <div className="shrink-0 border-t border-brand-gold/20 bg-brand-ivory px-3 py-2 pb-[env(safe-area-inset-bottom)] flex gap-2 items-end">
        <textarea
          ref={inputRef}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message…"
          rows={1}
          aria-label="Message input"
          className="flex-1 text-sm border border-surface rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-brand-emerald bg-white resize-none max-h-28 leading-relaxed"
          disabled={sending}
          style={{ overflowY: inputText.split('\n').length > 2 ? 'auto' : 'hidden' }}
        />
        <button
          type="button"
          onClick={() => sendMessage(inputText)}
          disabled={!inputText.trim() || sending}
          aria-label="Send message"
          className="w-9 h-9 rounded-xl bg-brand-emerald hover:bg-primary-hover disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        >
          <Send size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Talk to a person — persistent */}
      <div className="shrink-0 px-3 pb-2 bg-brand-ivory">
        <button
          type="button"
          onClick={handleHandoff}
          disabled={handoffState === 'pending' || handoffState === 'done'}
          aria-label="Request human support agent"
          className={[
            'w-full flex items-center justify-center gap-1.5 text-xs py-1.5 px-3 rounded-xl border transition-colors font-medium',
            handoffState === 'done'
              ? 'border-brand-emerald/30 text-brand-emerald/60 bg-brand-emerald/5 cursor-default'
              : handoffState === 'pending'
              ? 'border-brand-gold/40 text-brand-gold bg-brand-gold/5 cursor-wait'
              : 'border-brand-charcoal/20 text-brand-charcoal/70 hover:border-brand-emerald hover:text-brand-emerald hover:bg-brand-emerald/5',
          ].join(' ')}
        >
          <UserCheck size={13} aria-hidden="true" />
          {handoffLabel}
        </button>
      </div>

      {/* Contact options */}
      <EllineaContactOptions />
    </div>
  );
}
