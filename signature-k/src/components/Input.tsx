import React, { InputHTMLAttributes, forwardRef } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, id, ...props }, ref) => {
    const inputId = id || label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-2 w-full">
        <label htmlFor={inputId} className="text-sm text-foreground">
          {label}
        </label>
        <input
          id={inputId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          className={`px-4 py-3 min-h-[44px] bg-surface-1 border rounded-sm text-base text-foreground placeholder:text-muted transition-colors duration-150 focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/30 ${
            error ? 'border-error focus:border-error focus:ring-error/30' : 'border-border'
          } ${className}`}
          {...props}
        />
        {error && (
          <span id={`${inputId}-error`} className="text-sm text-error font-medium" role="alert">
            {error}
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';