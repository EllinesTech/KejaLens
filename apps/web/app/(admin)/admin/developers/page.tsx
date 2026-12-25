'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function DeveloperManagementPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Developer Management</h1>
      <p className="text-sm text-ink-secondary mb-6">
        Manage property developer accounts and projects.
      </p>
      <div className="bg-white rounded-xl border border-surface p-6">
        <p className="text-sm text-muted mb-4">Loading developer records…</p>
        <RowListSkeleton count={5} />
      </div>
    </div>
  );
}
