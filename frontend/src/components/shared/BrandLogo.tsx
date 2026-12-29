import React from 'react';

export interface BrandLogoProps {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
  className?: string;
}

/**
 * Common PhysioApp brand logo used across both Doctor and Patient portals,
 * adopting the Doctor Portal spine/posture wave mark per design unification.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const boxClasses = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const svgClasses = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';

  return (
    <span className={`inline-flex items-center gap-gutter-sm ${className}`}>
      <span
        className={`inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary shrink-0 ${boxClasses}`}
      >
        <svg
          className={svgClasses}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v18" />
          <path d="M5 9c3.5 0 5-2 7-2s3.5 2 7 2" />
          <path d="M7 15c2.5 0 3.5-1.5 5-1.5s2.5 1.5 5 1.5" />
        </svg>
      </span>
      {showWordmark && (
        <span className="font-headline text-headline-sm text-light-primary tracking-tight">
          PhysioApp
        </span>
      )}
    </span>
  );
};
