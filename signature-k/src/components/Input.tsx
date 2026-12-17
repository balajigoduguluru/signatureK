import React, { InputHTMLAttributes, forwardRef } from 'react';
import { AlertCircle } from 'lucide-react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className = '', label, error, hint, id, ...props }, ref) => {
    const inputId = id || label.toLowerCase().replace(/\s+/g, '-');

    return (
      <div className="flex flex-col gap-[var(--space-2xs,8px)] w-full">
        <label
          htmlFor={inputId}
          className="text-[11px] font-sans font-medium uppercase tracking-[0.16em] text-ink-secondary"
        >
          {label}
        </label>
        <div className="relative">
          <input
            id={inputId}
            ref={ref}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
            className={`w-full px-4 py-3 min-h-[44px] bg-surface-canvas border rounded-[2px] text-sm font-sans tabular-nums text-ink-primary placeholder:text-ink-muted/60 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-accent-signature focus-visible:border-accent-signature ${
              error
                ? 'border-status-danger-border focus-visible:border-status-danger-fg focus-visible:outline-status-danger-fg'
                : 'border-hairline'
            } ${className}`}
            {...props}
          />
        </div>
        {hint && !error && (
          <p id={`${inputId}-hint`} className="text-xs text-ink-muted font-sans">
            {hint}
          </p>
        )}
        {error && (
          <span
            id={`${inputId}-error`}
            className="inline-flex items-center gap-1.5 text-xs text-status-danger-fg font-medium font-sans"
            role="alert"
          >
            <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
            <span>{error}</span>
          </span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';