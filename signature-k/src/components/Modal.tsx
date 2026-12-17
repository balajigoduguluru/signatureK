import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  maxWidthClassName?: string;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidthClassName = 'max-w-[560px]',
  returnFocusRef,
  children,
}) => {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    // Save previous active element (or explicit trigger ref) for restoration on close
    const explicitReturnTarget = returnFocusRef?.current ?? null;
    previousFocusRef.current = document.activeElement as HTMLElement | null;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      // Focus trap
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    // Focus first focusable element inside modal
    const focusable = modalRef.current?.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    focusable?.focus();

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';

      // Graceful focus restoration: explicit trigger ref or saved active element, with fallback for unmounted rows
      const target = explicitReturnTarget ?? previousFocusRef.current;
      if (target && document.body.contains(target)) {
        target.focus();
      } else {
        const fallback =
          document.querySelector<HTMLElement>('main') ||
          document.querySelector<HTMLElement>('table') ||
          document.body;
        fallback?.focus();
      }
    };
  }, [isOpen, onClose, returnFocusRef]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 sm:p-6 animate-fade-in motion-reduce:animate-none">
      {/* Scrim Overlay */}
      <div
        className="absolute inset-0 bg-surface-scrim backdrop-blur-sm transition-opacity duration-300 cursor-pointer motion-reduce:transition-none"
        onClick={onClose}
        aria-hidden="true"
      />
      {/* Modal Dialog Card */}
      <div
        ref={modalRef}
        data-modal-trap
        className={`relative w-full ${maxWidthClassName} max-h-[92vh] overflow-y-auto bg-surface-elevated border border-hairline rounded-[4px] p-6 sm:p-8 shadow-monograph text-ink-primary z-10 motion-reduce:transform-none`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
      >
        {title && (
          <div className="flex items-start justify-between pb-4 mb-6 border-b border-hairline">
            <div>
              <h2 id="modal-title" className="font-serif text-2xl text-ink-primary font-medium pb-0.5">
                {title}
              </h2>
              {subtitle && (
                <p className="text-xs text-ink-muted font-sans mt-0.5">{subtitle}</p>
              )}
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-[2px] hover:bg-surface-gallery text-ink-muted hover:text-ink-primary transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent-signature"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="text-ink-secondary text-sm leading-relaxed">{children}</div>
      </div>
    </div>
  );
};