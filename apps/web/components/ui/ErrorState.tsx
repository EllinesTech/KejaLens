import React from 'react';

interface ErrorStateProps {
  /** Name of the section that failed, e.g. "Saved Properties" */
  section: string;
  /** Called when the user clicks "Try again" */
  onRetry: () => void;
}

/**
 * Reusable error state shown when a data section fetch fails.
 * Displays an error icon, a short message, and a retry button.
 */
export function ErrorState({ section, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-center border border-dashed border-surface rounded-xl bg-surface">
      {/* Error icon */}
      <svg
        className="h-8 w-8 text-red-400"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
        strokeWidth={1.5}
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"
        />
      </svg>
      <p className="text-sm text-ink-secondary">
        Could not load <span className="font-medium">{section}</span>.
      </p>
      <button
        onClick={onRetry}
        className="mt-1 px-4 py-2 text-sm font-medium text-white bg-primary hover:bg-primary-hover rounded-lg transition-colors"
      >
        Try again
      </button>
    </div>
  );
}
