import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={[
        'bg-surface rounded-2xl shadow-sm border border-surface overflow-hidden',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: CardProps) {
  return (
    <div className={['px-5 py-4 border-b border-surface/60', className].join(' ')}>
      {children}
    </div>
  );
}

export function CardBody({ children, className = '' }: CardProps) {
  return (
    <div className={['px-5 py-4', className].join(' ')}>
      {children}
    </div>
  );
}

export function CardFooter({ children, className = '' }: CardProps) {
  return (
    <div className={['px-5 py-4 border-t border-surface/60', className].join(' ')}>
      {children}
    </div>
  );
}
