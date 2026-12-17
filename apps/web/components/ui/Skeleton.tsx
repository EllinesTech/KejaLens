import React from 'react';

type SkeletonVariant = 'text' | 'rect' | 'circle';

interface SkeletonProps {
  className?: string;
  variant?: SkeletonVariant;
}

const variantClasses: Record<SkeletonVariant, string> = {
  text: 'h-4 w-full rounded',
  rect: 'rounded-xl',
  circle: 'rounded-full',
};

export function Skeleton({ className = '', variant = 'rect' }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={[
        'animate-pulse bg-muted/20',
        variantClasses[variant],
        className,
      ].join(' ')}
    />
  );
}
