'use client';

import * as React from 'react';
import { cn } from '@/utils/cn';

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  onOpenChange(value: boolean): void;
  children: React.ReactNode;
}

export function Dialog({ open, title, description, onOpenChange, children }: DialogProps) {
  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onOpenChange(false);
      }
    }

    if (open) {
      document.addEventListener('keydown', onKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div className="modal d-block modal-backdrop-soft" tabIndex={-1} role="dialog" aria-modal="true">
      <div className="modal-dialog modal-lg modal-dialog-centered" role="document">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title fw-bold">{title}</h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={() => onOpenChange(false)} />
          </div>
          {description ? <div className="modal-body"><p className="small text-muted">{description}</p></div> : null}
          <div className="modal-body">{children}</div>
        </div>
      </div>
    </div>
  );
}
