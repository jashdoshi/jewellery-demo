/** Presentation: a native modal dialog that opens and closes from a prop, used for the bag, search and enquiries. */
'use client';

import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { Icon } from './Header';

/**
 * Opening a modal dialog puts focus on its first control, the close button, and iOS Safari draws the focus ring
 * there even when the dialog was opened with a tap. Start on the heading instead: screen readers announce it and
 * one Tab still reaches the close button, with its ring. Content that focuses itself (the search field) is left be.
 */
function startOnHeading(
  closeButton: HTMLButtonElement | null,
  heading: HTMLHeadingElement | null,
): void {
  if (document.activeElement === closeButton) heading?.focus();
}

export function Dialog({
  open,
  onClose,
  label,
  variant = 'sheet',
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  variant?: 'sheet' | 'top' | 'center';
  children: ReactNode;
}): ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect((): void => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      startOnHeading(closeRef.current, headingRef.current);
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className={`ah-dialog ah-dialog--${variant}`}
      aria-label={label}
      onClose={onClose}
      onClick={(event): void => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="ah-dialog-body">
        <div className="ah-dialog-head">
          <h2 ref={headingRef} tabIndex={-1}>
            {label}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="ah-icon-button"
            aria-label="Close"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
