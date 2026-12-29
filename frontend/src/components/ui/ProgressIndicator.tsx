import React from 'react';

export interface ProgressIndicatorProps {
  value: number; // 0 to 100
  variant?: 'bar' | 'ring';
  label?: string;
  showPercent?: boolean;
  tone?: 'secondary' | 'primary' | 'warning' | 'success';
  size?: number;
  className?: string;
}

const BAR_TONES = {
  secondary: 'bg-light-secondary',
  primary: 'bg-light-primary',
  warning: 'bg-warning',
  success: 'bg-success',
};

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({
  value,
  variant = 'bar',
  label,
  showPercent = true,
  tone = 'secondary',
  size = 80,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));

  if (variant === 'ring') {
    const strokeWidth = 8;
    const radius = 34;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (clamped / 100) * circumference;

    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
        style={{ width: size, height: size }}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? `${clamped}% completed`}
      >
        <svg className="w-full h-full -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            className="stroke-light-surface-variant"
            strokeWidth={strokeWidth}
          />
          <circle
            cx="40"
            cy="40"
            r={radius}
            fill="none"
            className="stroke-light-secondary transition-all duration-surface-enter"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        {showPercent && (
          <span className="absolute font-title text-title-md text-light-primary tabular-nums">
            {clamped}%
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`w-full flex items-center gap-gutter-sm ${className}`}>
      <div
        className="flex-1 h-2 bg-light-surface-container-high rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? `${clamped}% progress`}
      >
        <div
          className={`h-full rounded-full transition-all duration-surface-enter ${BAR_TONES[tone]}`}
          style={{ width: `${clamped}%` }}
        />
      </div>
      {showPercent && (
        <span className="font-label text-label-md text-light-on-surface tabular-nums shrink-0">
          {clamped}%
        </span>
      )}
    </div>
  );
};
