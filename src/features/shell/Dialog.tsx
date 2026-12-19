/** Presentation: a native modal dialog that opens and closes from a prop, used for the bag, search and enquiries. */
'use client';

import { useEffect, useRef } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { Icon } from './Header';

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
  useEffect((): void => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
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
          <h2>{label}</h2>
          <button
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
