import React from 'react';
import { Home } from 'lucide-react';
import { PropertyCard, PropertyCardProps } from './PropertyCard';

interface PropertyGridProps {
  properties: PropertyCardProps[];
  columns?: 2 | 3 | 4;
  emptyMessage?: string;
}

const colClasses: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export function PropertyGrid({
  properties,
  columns = 3,
  emptyMessage = 'No properties found.',
}: PropertyGridProps) {
  if (properties.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 py-20 text-ink-secondary">
        <Home size={48} className="text-muted" />
        <p className="text-base">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={['grid gap-6', colClasses[columns]].join(' ')}>
      {properties.map((prop) => (
        <PropertyCard key={prop.id} {...prop} />
      ))}
    </div>
  );
}
