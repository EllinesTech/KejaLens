'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function RefundsPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Refunds</h1>
      <p className="text-sm text-gray-500 mb-6">Review and process refund requests.</p>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-400 mb-4">Loading refund requests…</p>
        <RowListSkeleton count={5} />
      </div>
    </div>
  );
}
