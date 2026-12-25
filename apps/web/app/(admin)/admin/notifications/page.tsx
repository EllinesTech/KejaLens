'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function NotificationsPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Notifications</h1>
      <p className="text-sm text-ink-secondary mb-6">Send and manage platform-wide notifications.</p>
      <div className="bg-white rounded-xl border border-surface p-6">
        <p className="text-sm text-muted mb-4">Loading notification records…</p>
        <RowListSkeleton count={5} />
      </div>
    </div>
  );
}
