import React from 'react';

export interface SearchBarProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  value: string;
  onValueChange: (value: string) => void;
  containerClassName?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  value,
  onValueChange,
  placeholder = 'Search...',
  'aria-label': ariaLabel = 'Search',
  containerClassName = '',
  className = '',
  ...props
}) => {
  return (
    <div role="search" className={`relative flex items-center w-full ${containerClassName}`}>
      <span
        className="material-symbols-outlined text-headline-sm text-light-on-surface-variant absolute left-3 pointer-events-none"
        aria-hidden="true"
      >
        search
      </span>
      <input
        type="search"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={[
          'w-full pl-10 pr-10 py-gutter-sm rounded bg-light-surface-container-low border border-light-outline-variant',
          'font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant',
          'focus:bg-light-surface-container-lowest focus:border-light-secondary focus:ring-1 focus:ring-light-secondary focus:outline-none',
          'transition-colors duration-state-change ease-state-change',
          className,
        ].join(' ')}
        {...props}
      />
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onValueChange('')}
          aria-label="Clear search"
          className="absolute right-2 inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      )}
    </div>
  );
};
