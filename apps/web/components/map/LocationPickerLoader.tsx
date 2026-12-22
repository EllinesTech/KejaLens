'use client';
import React from 'react';
import dynamic from 'next/dynamic';
import type { LocationPickerProps } from './LocationPicker';

const LocationPickerLoader = dynamic(() => import('./LocationPicker'), {
  ssr: false,
  loading: () => (
    <div className="h-72 rounded-xl bg-surface animate-pulse" aria-label="Loading map…" />
  ),
}) as React.ComponentType<LocationPickerProps>;

export default LocationPickerLoader;
