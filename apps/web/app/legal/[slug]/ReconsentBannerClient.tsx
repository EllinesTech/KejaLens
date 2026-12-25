'use client';
import React from 'react';
import { useSearchParams } from 'next/navigation';
import ReconsentButtonClient from './ReconsentButtonClient';

// Renders the re-consent banner only when ?reconsent=true is present in the URL.
// This keeps the parent legal page fully static (output: "export" compatible).
export default function ReconsentBannerClient() {
  const searchParams = useSearchParams();
  if (searchParams.get('reconsent') !== 'true') return null;

  return (
    <div className="mb-8 rounded-xl border-2 border-[#1B5E3B] bg-emerald-50 p-6">
      <h2 className="text-[#1B5E3B] font-bold text-lg mb-2">Updated Terms of Service</h2>
      <p className="text-sm text-gray-700 mb-4">
        Our Terms of Service have been updated. Please review the current version below and
        accept to continue using KejaLens.
      </p>
      <ReconsentButtonClient />
    </div>
  );
}
