'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function CustomerSupportPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Customer Support</h1>
      <p className="text-sm text-ink-secondary mb-6">View open support tickets and respond to users.</p>
      <div className="bg-white rounded-xl border border-surface p-6">
        <p className="text-sm text-muted mb-4">Loading support tickets…</p>
        <RowListSkeleton count={6} />
      </div>
    </div>
  );
}
