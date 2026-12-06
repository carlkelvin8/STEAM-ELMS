'use client';

import * as React from 'react';
import { createPortal } from 'react-dom';

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  onOpenChange(value: boolean): void;
  children: React.ReactNode;
}

export function Dialog({ open, title, description, onOpenChange, children }: DialogProps) {
  const [mounted, setMounted] = React.useState(false);
  const titleId = React.useId();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onOpenChange(false);
      }
    }

    if (open) {
      window.addEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = '';
    };
  }, [open, onOpenChange]);

  if (!open || !mounted) return null;

  return createPortal(
    <div
      className="modal d-block modal-backdrop-soft"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onOpenChange(false);
        }
      }}
    >
      <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
        <div className="modal-content">
          <div className="modal-header">
            <h5 id={titleId} className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => onOpenChange(false)} />
          </div>
          {description ? <div className="modal-body pb-0"><p className="small text-muted mb-0">{description}</p></div> : null}
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
}
