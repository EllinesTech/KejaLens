'use client';

export function EllineaTypingIndicator() {
  return (
    <div className="flex justify-start" aria-label="Ellinea is typing" aria-live="polite">
      <div className="bg-white border border-surface rounded-2xl rounded-bl-sm shadow-sm px-4 py-3 flex items-center gap-1">
        <span className="ellinea-typing-dot" />
        <span className="ellinea-typing-dot" style={{ animationDelay: '0.15s' }} />
        <span className="ellinea-typing-dot" style={{ animationDelay: '0.3s' }} />
      </div>
    </div>
  );
}
