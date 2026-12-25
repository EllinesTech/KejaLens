'use client';

import React from 'react';
import { ShieldCheck, ShieldOff } from 'lucide-react';

interface VerificationBadgeProps {
  isVerified: boolean;
  verifiedAt?: string;
  documentType?: string;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-KE', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function VerificationBadge({ isVerified, verifiedAt, documentType }: VerificationBadgeProps) {
  if (isVerified) {
    const tooltipParts: string[] = ['This listing has been verified by KejaLens.'];
    if (documentType) tooltipParts.push(`Document type: ${documentType}.`);
    if (verifiedAt) tooltipParts.push(`Verified on ${formatDate(verifiedAt)}.`);
    const tooltip = tooltipParts.join(' ');

    return (
      <span
        title={tooltip}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800 cursor-help"
      >
        <ShieldCheck size={12} />
        Verified
      </span>
    );
  }

  return (
    <span
      title="This listing has not been verified"
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 cursor-help"
    >
      <ShieldOff size={12} />
      Unverified
    </span>
  );
}
