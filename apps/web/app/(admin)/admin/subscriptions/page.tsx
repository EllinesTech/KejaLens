'use client';

import React from 'react';
import { RowListSkeleton } from '../../../../components/ui/Skeleton';

export default function SubscriptionsPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Subscriptions</h1>
      <p className="text-sm text-gray-500 mb-6">Manage active, expired, and cancelled subscriptions.</p>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-400 mb-4">Loading subscriptions…</p>
        <RowListSkeleton count={6} />
      </div>
    </div>
  );
}
