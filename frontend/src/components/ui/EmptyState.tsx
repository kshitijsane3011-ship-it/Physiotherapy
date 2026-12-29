import React from 'react';
import { Button } from './Button';

export interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  tone?: 'neutral' | 'teal' | 'warning';
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

const TONE_CLASSES = {
  neutral: 'bg-light-surface-container-low text-light-secondary',
  teal: 'bg-light-secondary-container text-light-on-secondary-container',
  warning: 'bg-warning-container text-on-warning-container',
};

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'assignment_late',
  title,
  description,
  tone = 'neutral',
  actionLabel,
  onAction,
  className = '',
}) => {
  return (
    <article
      className={`w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-sm ${className}`}
    >
      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center ${TONE_CLASSES[tone]}`}
      >
        <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
          {icon}
        </span>
      </div>
      <h3 className="font-title text-title-lg text-light-primary">{title}</h3>
      <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-md">
        {description}
      </p>
      {actionLabel && onAction && (
        <div className="pt-gutter-xs">
          <Button variant="outline" size="md" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </article>
  );
};
