'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export type CommandItem = {
  label: string;
  description: string;
  href: string;
  category: string;
};

export function CommandPalette({ items }: { items: CommandItem[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 10);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [items, query]);

  const navigate = (href: string) => {
    setOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        className="btn-icon d-inline-flex d-sm-none"
        onClick={() => setOpen(true)}
        aria-label="Quick search"
        title="Quick search (Ctrl+K)"
      >
        <Search size={16} />
      </button>

      <button
        type="button"
        className="ws-search-trigger d-none d-sm-inline-flex"
        onClick={() => setOpen(true)}
        aria-label="Quick search"
        title="Quick search (Ctrl+K)"
      >
        <Search size={14} className="ws-search-trigger__icon" />
        <span className="ws-search-trigger__text">Search pages, labs...</span>
        <kbd className="ws-kbd">Ctrl K</kbd>
      </button>

      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery('');
        }}
        title="Quick jump"
        description="Search workspace pages, AR labs, and tools."
      >
        <div className="d-grid gap-3">
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a page or feature name..."
            aria-label="Quick search input"
          />
          <div className="d-grid gap-2" style={{ maxHeight: 300, overflowY: 'auto' }}>
            {filtered.length === 0 ? (
              <p className="small text-muted mb-0">No matching destinations found.</p>
            ) : (
              filtered.map((item) => (
                <button
                  key={`${item.category}-${item.href}-${item.label}`}
                  type="button"
                  className="btn btn-soft text-start d-flex align-items-center justify-content-between gap-2 p-2 px-3"
                  onClick={() => navigate(item.href)}
                >
                  <div className="min-w-0">
                    <span className="d-block fw-semibold small text-truncate">{item.label}</span>
                    <span className="d-block text-muted text-truncate" style={{ fontSize: '0.75rem' }}>
                      {item.description}
                    </span>
                  </div>
                  <Badge variant="secondary">{item.category}</Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </Dialog>
    </>
  );
}
