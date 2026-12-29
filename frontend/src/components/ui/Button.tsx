import React from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: string;
  rightIcon?: string;
  fullWidth?: boolean;
  isLoading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-light-primary text-light-on-primary hover:bg-light-primary-container hover:text-light-on-primary-container focus-visible:ring-light-secondary',
  secondary:
    'bg-light-secondary text-light-on-secondary hover:opacity-90 focus-visible:ring-light-primary',
  outline:
    'bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-container-low focus-visible:ring-light-secondary',
  ghost:
    'bg-transparent text-light-primary hover:bg-light-surface-container-low focus-visible:ring-light-secondary',
  danger:
    'bg-light-error-container border border-light-error text-light-on-error-container hover:opacity-95 focus-visible:ring-light-error',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-gutter-sm py-1.5 text-label-md gap-gutter-xs',
  md: 'min-h-[44px] px-gutter-md py-gutter-sm text-label-lg gap-gutter-sm',
  lg: 'min-h-[52px] px-gutter-lg py-3.5 text-label-lg gap-gutter-sm',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      leftIcon,
      rightIcon,
      fullWidth = false,
      isLoading = false,
      disabled,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || isLoading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={[
          'inline-flex items-center justify-center rounded font-label transition-colors duration-state-change ease-state-change',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
          'disabled:opacity-50 disabled:cursor-not-allowed',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {isLoading ? (
          <span
            className="w-4 h-4 rounded-full border-2 border-current border-t-transparent animate-spin"
            aria-hidden="true"
          />
        ) : (
          leftIcon && (
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {leftIcon}
            </span>
          )
        )}
        <span>{children}</span>
        {!isLoading && rightIcon && (
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            {rightIcon}
          </span>
        )}
      </button>
    );
  },
);

Button.displayName = 'Button';
