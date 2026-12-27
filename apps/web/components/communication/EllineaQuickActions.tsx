'use client';

const QUICK_ACTIONS = [
  'Find a home to rent',
  'Explore properties to buy',
  'List my property',
  'Help with my account',
  'Ask me anything',
] as const;

interface Props {
  onSelect: (text: string) => void;
  visible: boolean;
}

export function EllineaQuickActions({ onSelect, visible }: Props) {
  if (!visible) return null;

  return (
    <div className="px-4 pb-3" role="group" aria-label="Quick actions">
      <p className="text-xs text-muted mb-2 font-medium">Quick actions:</p>
      <div className="flex flex-wrap gap-2">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action}
            type="button"
            onClick={() => onSelect(action)}
            className="text-xs px-3 py-1.5 rounded-full border border-brand-emerald/40 text-brand-emerald bg-white hover:bg-brand-emerald hover:text-white transition-colors duration-150 font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold"
          >
            {action}
          </button>
        ))}
      </div>
    </div>
  );
}
