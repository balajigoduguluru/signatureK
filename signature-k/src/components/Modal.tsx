import React, { useEffect } from 'react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
      const focusable = document.querySelector<HTMLElement>('[data-modal-trap] button, [data-modal-trap] a, [data-modal-trap] input');
      focusable?.focus();
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 bg-surface-overlay backdrop-blur-sm transition-opacity duration-300 cursor-pointer"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        data-modal-trap
        className="relative w-[90%] max-w-[500px] bg-surface-3 border border-border rounded-lg p-8 shadow-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
      >
        {title && (
          <div className="flex items-center justify-between mb-6">
            <h2 id="modal-title" className="font-display text-xl text-foreground">
              {title}
            </h2>
            <button
              onClick={onClose}
              className="p-2 rounded-sm hover:bg-surface-2 text-muted transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-ring"
              aria-label="Close modal"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        )}
        <div className="text-foreground">{children}</div>
      </div>
    </div>
  );
};