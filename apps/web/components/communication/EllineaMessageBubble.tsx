'use client';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  body: string;
  createdAt: string;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

interface Props {
  message: ChatMessage;
}

export function EllineaMessageBubble({ message }: Props) {
  const isUser = message.role === 'user';
  const isSystem = message.role === 'system';
  const time = formatTime(message.createdAt);

  if (isUser) {
    return (
      <div className="flex justify-end ellinea-message-enter">
        <div className="max-w-[85%] flex flex-col items-end gap-0.5">
          <div className="bg-brand-emerald text-white rounded-2xl rounded-br-sm px-4 py-2.5 text-sm leading-relaxed shadow-sm">
            {message.body}
          </div>
          {time && (
            <span className="text-[10px] text-muted px-1" aria-hidden="true">
              {time}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (isSystem) {
    return (
      <div className="flex justify-center ellinea-message-enter">
        <div className="max-w-[90%] bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl px-4 py-2.5 text-sm text-center leading-relaxed">
          {message.body}
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex justify-start ellinea-message-enter">
      <div className="max-w-[85%] flex flex-col items-start gap-0.5">
        <div className="bg-white border border-surface text-brand-charcoal rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm leading-relaxed shadow-sm">
          <span className="text-[10px] font-semibold text-brand-emerald block mb-1 uppercase tracking-wide">
            Ellinea
          </span>
          {message.body}
        </div>
        {time && (
          <span className="text-[10px] text-muted px-1" aria-hidden="true">
            {time}
          </span>
        )}
      </div>
    </div>
  );
}
