'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { getEnv } from './env';

interface AuthUser {
  id: string;
  email: string;
  roles: string[];
  emailVerified: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  refresh: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: false,
  refresh: () => undefined,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = async () => {
    try {
      const apiUrl = getEnv().NEXT_PUBLIC_API_URL.replace(/\/$/, '');
      const res = await fetch(`${apiUrl}/me`, {
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        setUser({
          id: data.id,
          email: data.email,
          roles: data.roles ?? [],
          emailVerified: !!data.emailVerifiedAt,
        });
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, refresh: fetchUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
