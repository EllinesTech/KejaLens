'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function ContentManagementPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-ink mb-2">Content Management</h1>
      <p className="text-sm text-ink-secondary mb-6">Manage site pages, banners, and editorial content.</p>
      <div className="bg-white rounded-xl border border-surface p-6">
        <p className="text-sm text-muted mb-4">Loading content blocks…</p>
        <RowListSkeleton count={4} />
      </div>
    </div>
  );
}
