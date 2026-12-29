import React from 'react';

export type CardVariant = 'elevated' | 'outlined' | 'subtle';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  as?: 'article' | 'section' | 'div';
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  elevated:
    'bg-light-surface-container-lowest border border-light-outline-variant shadow-sm',
  outlined: 'bg-light-surface-container-lowest border border-light-outline-variant',
  subtle: 'bg-light-surface-container-low border border-light-outline-variant',
};

const PADDING_CLASSES: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-gutter-sm',
  md: 'p-gutter-md',
  lg: 'p-gutter-lg',
};

export const Card: React.FC<CardProps> = ({
  variant = 'elevated',
  padding = 'md',
  as: Component = 'article',
  className = '',
  children,
  ...props
}) => {
  return (
    <Component
      className={[
        'rounded-md text-light-on-surface',
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </Component>
  );
};
