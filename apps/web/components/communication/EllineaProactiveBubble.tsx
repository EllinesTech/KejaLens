'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

const WELCOME_SEEN_KEY = 'ellinea_welcome_seen';
const SHOW_DELAY_MS = 4000;

interface Props {
  onOpen: () => void;
}

export function EllineaProactiveBubble({ onOpen }: Props) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Don't show if already seen this session
    if (typeof window !== 'undefined' && sessionStorage.getItem(WELCOME_SEEN_KEY)) return;

    const timer = setTimeout(() => {
      // Mark as seen the moment the invitation becomes visible, so a remount
      // (e.g. after opening/closing the chat) cannot re-trigger the timer.
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(WELCOME_SEEN_KEY, '1');
      }
      setVisible(true);
    }, SHOW_DELAY_MS);

    return () => clearTimeout(timer);
  }, []);

  function dismiss() {
    setVisible(false);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(WELCOME_SEEN_KEY, '1');
    }
  }

  function handleOpen() {
    dismiss();
    onOpen();
  }

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-[calc(env(safe-area-inset-bottom)+9.5rem)] md:bottom-[7.5rem] right-4 z-[55] max-w-[calc(100vw-2rem)] sm:max-w-xs ellinea-bubble-enter"
      role="dialog"
      aria-label="Welcome message from Ellinea"
      aria-live="polite"
    >
      <div className="bg-brand-ivory border border-brand-gold/30 shadow-xl rounded-2xl px-4 py-3 relative">
        {/* Dismiss button */}
        <button
          onClick={dismiss}
          aria-label="Dismiss welcome message"
          className="absolute top-2 right-2 p-1 rounded-full text-muted hover:text-brand-charcoal hover:bg-surface transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
        >
          <X size={12} />
        </button>

        {/* Message */}
        <button
          type="button"
          onClick={handleOpen}
          className="text-left w-full pr-4 focus:outline-none group"
          aria-label="Open Ellinea chat"
        >
          <p className="text-sm text-brand-charcoal leading-relaxed font-serif group-hover:text-brand-emerald transition-colors">
            Hi there! 👋 Looking for a place to call home? I&apos;m Ellinea. Let&apos;s find it
            together.
          </p>
          <span className="text-xs text-brand-emerald font-medium mt-1.5 block group-hover:underline">
            Start chatting →
          </span>
        </button>

        {/* Arrow pointing to launcher */}
        <div
          className="absolute -bottom-2 right-6 w-4 h-4 bg-brand-ivory border-r border-b border-brand-gold/30 rotate-45"
          aria-hidden="true"
        />
      </div>
    </div>
  );
}
