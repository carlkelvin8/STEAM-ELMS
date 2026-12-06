'use client';

import { useEffect, useState } from 'react';
import { Keyboard } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], label: 'Open Quick Jump search' },
  { keys: ['Ctrl', 'B'], label: 'Collapse or expand sidebar' },
  { keys: ['Alt', 'T'], label: 'Toggle light / dark theme' },
  { keys: ['?'], label: 'Open keyboard shortcuts help' },
  { keys: ['Esc'], label: 'Close active modal or popover' }
] as const;

export function KeyboardShortcutsModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        className="ws-action-btn"
        onClick={() => setOpen(true)}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard size={16} />
      </button>

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Keyboard shortcuts"
        description="Navigate Saint Francis LMS faster with workspace shortcuts."
      >
        <div className="d-grid gap-2">
          {SHORTCUTS.map((item) => (
            <div
              key={item.label}
              className="rounded-3 border px-3 py-2 d-flex align-items-center justify-content-between gap-3"
            >
              <span className="small fw-medium text-strong">{item.label}</span>
              <span className="d-inline-flex align-items-center gap-1">
                {item.keys.map((k) => (
                  <kbd key={k} className="ws-kbd">
                    {k}
                  </kbd>
                ))}
              </span>
            </div>
          ))}
        </div>
      </Dialog>
    </>
  );
}
