'use client';

import { useEffect, useState, useCallback } from 'react';
import { getEnv } from './env';

/**
 * FEAT-002 — returns the authenticated user's total unread message count.
 * Fetches on mount and on window focus. No polling. Returns 0 on failure.
 */
export function useUnreadCount(): { count: number; refresh: () => void } {
  const [count, setCount] = useState(0);

  const refresh = useCallback(() => {
    let apiBase = '';
    try {
      apiBase = getEnv().NEXT_PUBLIC_API_URL;
    } catch {
      return;
    }
    fetch(`${apiBase}/messages/unread-count`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.count === 'number') {
          setCount(data.count);
        }
      })
      .catch(() => {
        // Not logged in or network error — keep count at 0
      });
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  return { count, refresh };
}
