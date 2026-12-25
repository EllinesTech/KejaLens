'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function LegalPolicyPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Legal & Policy</h1>
      <p className="text-sm text-gray-500 mb-6">Manage terms of service, privacy policy, and legal documents.</p>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-400 mb-4">Loading legal documents…</p>
        <RowListSkeleton count={4} />
      </div>
    </div>
  );
}
