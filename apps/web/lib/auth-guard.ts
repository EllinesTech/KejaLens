'use client';

/**
 * Client-side auth guard helpers for dashboard routes.
 *
 * Because the site is a static export (output: 'export'), server-side
 * cookies() / redirect() are not available at build time. Auth guards are
 * implemented as a React hook that runs on the client after hydration, which
 * mirrors the existing pattern used in /account/* and /admin/* pages.
 *
 * Usage inside a 'use client' page component:
 *
 *   const { ready } = useAuthGuard({ requiredRole: 'ADVERTISER' });
 *   if (!ready) return null; // or a skeleton
 */

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from './auth-context';

export interface AuthGuardOptions {
  /**
   * If set, the user must have this role in their roles array.
   * Mismatch redirects are defined per route (see callers).
   */
  requiredRole?: string;
  /**
   * The path to redirect to when no token is found.
   * Defaults to /login?next=<currentPath>.
   */
  loginPath?: string;
  /**
   * Where to redirect when the role check fails.
   * Defaults to /dashboard.
   */
  roleMismatchPath?: string;
}

/**
 * Returns `{ ready: boolean }`.
 * `ready` is true once the auth check has resolved and the user is allowed
 * to view the page. While `ready` is false the caller should render nothing
 * (or a skeleton) to avoid a flash of protected content.
 */
export function useAuthGuard(options: AuthGuardOptions = {}): { ready: boolean } {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!user) {
      const currentPath =
        typeof window !== 'undefined' ? window.location.pathname : '/';
      const loginPath =
        options.loginPath ?? `/login?next=${encodeURIComponent(currentPath)}`;
      router.replace(loginPath);
      return;
    }

    if (options.requiredRole) {
      const hasRole = user.roles?.includes(options.requiredRole);
      if (!hasRole) {
        router.replace(options.roleMismatchPath ?? '/dashboard');
        return;
      }
    }

    setReady(true);
  }, [user, isLoading, router, options.loginPath, options.requiredRole, options.roleMismatchPath]);

  return { ready };
}
