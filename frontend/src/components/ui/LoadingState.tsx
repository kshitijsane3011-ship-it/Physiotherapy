import React from 'react';

export interface LoadingStateProps {
  variant?: 'spinner' | 'skeleton';
  label?: string;
  lines?: number;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  variant = 'spinner',
  label = 'Loading...',
  lines = 3,
  className = '',
}) => {
  if (variant === 'skeleton') {
    return (
      <div
        role="status"
        aria-label={label}
        className={`w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm animate-pulse ${className}`}
      >
        <div className="h-5 w-1/3 rounded bg-light-surface-container-high" />
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={`h-4 rounded bg-light-surface-container ${
              idx === lines - 1 ? 'w-2/3' : 'w-full'
            }`}
          />
        ))}
        <span className="sr-only">{label}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      className={`w-full flex flex-col items-center justify-center gap-gutter-sm py-gutter-xl text-center ${className}`}
    >
      <span
        className="w-9 h-9 rounded-full border-4 border-light-surface-variant border-t-light-secondary animate-spin"
        aria-hidden="true"
      />
      <p className="font-body text-body-md text-light-on-surface-variant">{label}</p>
    </div>
  );
};
