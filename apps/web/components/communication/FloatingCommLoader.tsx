'use client';

import dynamic from 'next/dynamic';

const FloatingComm = dynamic(() => import('./FloatingComm'), { ssr: false });

export function FloatingCommLoader() {
  return <FloatingComm />;
}
