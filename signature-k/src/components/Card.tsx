import React, { HTMLAttributes, forwardRef } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  variant?: 'default' | 'plate' | 'elevated';
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', interactive = false, variant = 'default', children, ...props }, ref) => {
    const baseStyles =
      'border border-hairline rounded-[4px] pb-0.5 overflow-visible transition-all duration-200 motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature';

    const variants = {
      default: 'bg-surface-elevated p-6 shadow-plate',
      plate:
        'bg-surface-gallery p-6 shadow-plate border-hairline-strong hover:border-accent-signature/40',
      elevated: 'bg-surface-elevated p-8 shadow-monograph border-hairline',
    };

    const interactiveStyles = interactive
      ? 'cursor-pointer hover:border-accent-signature/50 hover:-translate-y-0.5'
      : '';

    return (
      <div
        ref={ref}
        className={`${baseStyles} ${variants[variant]} ${interactiveStyles} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';