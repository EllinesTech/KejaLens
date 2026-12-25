'use client';
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, GitCompareArrows } from 'lucide-react';
import { useCompareStore } from '../../lib/compare-store';

export function CompareBar() {
  const { properties, remove, clear } = useCompareStore();

  if (properties.length < 2) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-surface shadow-lg">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-4">
        <span className="text-sm font-medium text-ink-secondary shrink-0">
          Compare ({properties.length}/3)
        </span>
        <div className="flex-1 flex items-center gap-3 overflow-x-auto">
          {properties.map((p) => (
            <div
              key={p.id}
              className="relative flex items-center gap-2 bg-surface border border-surface rounded-lg px-3 py-2 shrink-0"
            >
              <div className="relative w-10 h-10 rounded overflow-hidden shrink-0">
                <Image
                  src={p.imageUrl}
                  alt={p.title}
                  fill
                  className="object-cover"
                  sizes="40px"
                />
              </div>
              <span className="text-xs font-medium text-ink max-w-[120px] line-clamp-2">
                {p.title}
              </span>
              <button
                onClick={() => remove(p.id)}
                aria-label={`Remove ${p.title} from comparison`}
                className="ml-1 text-muted hover:text-ink-secondary transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={clear}
            className="text-xs text-muted hover:text-ink-secondary underline transition-colors"
          >
            Clear
          </button>
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-sm font-medium hover:bg-primary-hover transition-colors"
          >
            <GitCompareArrows size={16} />
            Compare
          </Link>
        </div>
      </div>
    </div>
  );
}
