import React from 'react';

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: string;
  prefixText?: string;
  rightAdornment?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      hint,
      error,
      leftIcon,
      prefixText,
      rightAdornment,
      containerClassName = '',
      className = '',
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

    return (
      <div className={`flex flex-col gap-gutter-xs w-full ${containerClassName}`}>
        {label && (
          <label
            htmlFor={inputId}
            className="font-label text-label-md text-light-on-surface"
          >
            {label}
          </label>
        )}

        <div
          className={[
            'relative flex items-center w-full min-h-[48px] rounded bg-light-surface-container-lowest border transition-colors duration-state-change ease-state-change overflow-hidden',
            error
              ? 'border-light-error focus-within:border-light-error focus-within:ring-2 focus-within:ring-light-error/20'
              : 'border-light-outline-variant focus-within:border-light-secondary focus-within:ring-2 focus-within:ring-light-secondary/20',
          ].join(' ')}
        >
          {prefixText && (
            <span className="inline-flex items-center justify-center px-gutter-md min-h-[48px] bg-light-surface-container-low border-r border-light-outline-variant font-mono text-label-lg text-light-primary tabular-nums select-none shrink-0">
              {prefixText}
            </span>
          )}

          {leftIcon && !prefixText && (
            <span
              className="pl-gutter-md text-light-on-surface-variant flex items-center shrink-0"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-[20px]">{leftIcon}</span>
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={[
              'w-full min-h-[48px] py-2.5 border-0 bg-transparent font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 focus:outline-none',
              leftIcon && !prefixText ? 'pl-gutter-sm' : 'pl-gutter-md',
              rightAdornment ? 'pr-12' : 'pr-gutter-md',
              className,
            ].join(' ')}
            {...props}
          />

          {rightAdornment && (
            <div className="absolute right-1.5 flex items-center">{rightAdornment}</div>
          )}
        </div>

        {error && (
          <p id={errorId} role="alert" className="font-body text-body-sm text-light-error">
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="font-body text-body-sm text-light-on-surface-variant">
            {hint}
          </p>
        )}
      </div>
    );
  },
);

Input.displayName = 'Input';
