'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function DeveloperManagementPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Developer Management</h1>
      <p className="text-sm text-gray-500 mb-6">
        Manage property developer accounts and projects.
      </p>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-400 mb-4">Loading developer records…</p>
        <RowListSkeleton count={5} />
      </div>
    </div>
  );
}
