'use client';

import React from 'react';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { useAuthGuard } from '../../lib/auth-guard';

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useAuthGuard({ requiredRole: 'ADMIN', roleMismatchPath: '/account' });

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="animate-pulse text-muted text-sm">Loading…</div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-surface">{children}</div>
      <Footer />
    </>
  );
}
