import React from 'react';

type SkeletonVariant = 'text' | 'rect' | 'circle' | 'card' | 'row';

interface SkeletonProps {
  className?: string;
  variant?: SkeletonVariant;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: 'h-4 w-full rounded',
  rect: 'rounded-xl',
  circle: 'rounded-full',
  // card — approximate shape of a PropertyCard (image + two text lines)
  card: 'rounded-2xl h-64 w-full',
  // row — approximate shape of a list row (single-line item)
  row: 'rounded-xl h-16 w-full',
};

export function Skeleton({ className = '', variant = 'rect' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={['animate-pulse bg-gray-200 rounded', variantClasses[variant], className].join(
        ' ',
      )}
    />
  );
}

/** Three card skeletons in a grid — use while listing data loads. */
export function CardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant="card" />
      ))}
    </div>
  );
}

/** Three row skeletons in a list — use while list data loads. */
export function RowListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} variant="row" />
      ))}
    </div>
  );
}
