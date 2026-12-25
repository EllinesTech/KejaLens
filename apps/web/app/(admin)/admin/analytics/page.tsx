'use client';

import React from 'react';
import { Skeleton } from '../../../../components/ui/Skeleton';

export default function AnalyticsPage() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Analytics</h1>
      <p className="text-sm text-gray-500 mb-6">Platform usage metrics, listing performance, and growth trends.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} variant="rect" className="h-28" />
        ))}
      </div>
      <Skeleton variant="rect" className="h-64" />
    </div>
  );
}
