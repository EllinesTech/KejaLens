'use client';

import { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onToggle: () => void;
  apiBase: string;
}

export function EllineaChatLauncher({ isOpen, onToggle, apiBase }: Props) {
  const [agentAvailable, setAgentAvailable] = useState(false);

  // Check agent availability once on mount
  useEffect(() => {
    let cancelled = false;
    fetch(`${apiBase}/ellinea/availability`, { credentials: 'include' })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (!cancelled && data?.available === true) {
          setAgentAvailable(true);
        }
      })
      .catch(() => {
        // Availability check failure is non-fatal; indicator stays hidden
      });
    return () => { cancelled = true; };
  }, [apiBase]);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isOpen ? 'Close Ellinea chat' : 'Open Ellinea chat assistant'}
      aria-expanded={isOpen}
      className={[
        // On mobile and tablet: sit clear of the cookie-consent banner strip
        // (which is tallest around 768px). At md+: 10rem from bottom.
        'ellinea-chat-launcher fixed bottom-[calc(env(safe-area-inset-bottom)+8rem)] md:bottom-[10rem] right-4 z-[55]',
        'w-14 h-14 rounded-full',
        'bg-brand-emerald hover:bg-primary-hover',
        'text-white',
        'shadow-[0_4px_24px_rgba(8,122,63,0.35)]',
        'flex items-center justify-center',
        'transition-colors duration-200',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2',
        // Breathing animation only when closed and motion is OK
        !isOpen ? 'ellinea-fab-pulse' : '',
      ].join(' ')}
    >
      {isOpen ? (
        <X size={22} aria-hidden="true" />
      ) : (
        <MessageCircle size={22} aria-hidden="true" />
      )}

      {/* Gold detail dot */}
      <span
        className="absolute top-0 right-0 w-3.5 h-3.5 rounded-full bg-brand-gold border-2 border-white"
        aria-hidden="true"
      />

      {/* Online indicator — only shown when agent is confirmed available */}
      {agentAvailable && !isOpen && (
        <span
          className="absolute bottom-0.5 left-0.5 w-3 h-3 rounded-full bg-green-400 border-2 border-white"
          aria-label="Support agent online"
          role="status"
        />
      )}
    </button>
  );
}
