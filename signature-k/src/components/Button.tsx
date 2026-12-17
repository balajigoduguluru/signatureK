import React, { ButtonHTMLAttributes, forwardRef } from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'atelier';
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className = '',
      variant = 'primary',
      size = 'md',
      fullWidth = false,
      loading = false,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    // Zero-pill discipline: 2px rounded corners, solid 1px keyboard focus, reduced-motion compliant
    const baseStyles =
      'inline-flex items-center justify-center rounded-[2px] font-sans font-medium transition-all duration-150 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none active:scale-[0.99] motion-reduce:transform-none motion-reduce:transition-none select-none';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-accent-signature text-ink-on-accent border border-accent-signature-active/40 shadow-plate hover:bg-accent-signature-hover hover:-translate-y-0.5 active:translate-y-0 active:scale-100 font-semibold tracking-wide',
      atelier:
        'bg-accent-signature text-ink-on-accent border border-accent-signature-active/40 uppercase tracking-[0.14em] text-xs font-semibold shadow-plate hover:bg-accent-signature-hover hover:-translate-y-0.5 active:translate-y-0',
      secondary:
        'bg-surface-elevated text-ink-primary border border-hairline hover:border-hairline-strong hover:bg-surface-gallery hover:text-ink-primary',
      outline:
        'bg-transparent text-accent-signature-text border border-accent-signature/60 hover:border-accent-signature hover:bg-accent-signature/10',
      ghost:
        'bg-transparent text-ink-muted hover:text-ink-primary hover:bg-surface-gallery',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-5 py-2.5 text-sm',
      lg: 'px-7 py-3.5 text-base',
    };

    const widthClass = fullWidth ? 'w-full' : '';

    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${widthClass} ${className}`}
        {...props}
      >
        {loading ? (
          <span className="inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none text-current" />
            <span>{children}</span>
          </span>
        ) : (
          children
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';