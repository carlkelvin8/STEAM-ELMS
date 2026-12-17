'use client';

import { useEffect, useState } from 'react';
import { Bookmark, Check, StickyNote } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { fetchLessonNotes, saveLessonNote } from '@/services/lessonNotesService';

export function LessonNotesPanel({
  lessonId,
  onSaved
}: {
  lessonId: string;
  onSaved?: (bookmarked: boolean, notes: string) => void;
}) {
  const [bookmarked, setBookmarked] = useState(false);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLessonNotes(lessonId)
      .then((rows) => {
        if (!active) return;
        const first = rows[0];
        setBookmarked(Boolean(first?.bookmarked));
        setNotes(first?.notes ?? '');
        setSavedAt(first?.updated_at ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lessonId]);

  const handleToggleBookmark = async () => {
    const prev = bookmarked;
    const next = !prev;
    setBookmarked(next);
    setSaving(true);
    try {
      const saved = await saveLessonNote({ lesson_id: lessonId, bookmarked: next });
      setSavedAt(saved.updated_at);
      onSaved?.(saved.bookmarked, saved.notes);
    } catch {
      setBookmarked(prev);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    setSaving(true);
    try {
      const saved = await saveLessonNote({ lesson_id: lessonId, notes, bookmarked });
      setSavedAt(saved.updated_at);
      onSaved?.(saved.bookmarked, saved.notes);
    } catch {
      // keep user notes intact without unhandled rejection
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-3 border p-3 d-grid gap-2 bg-body-tertiary">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <span className="small fw-semibold text-strong d-inline-flex align-items-center gap-2">
          <StickyNote size={14} className="text-primary" /> Personal Study Notes
        </span>
        <Button
          type="button"
          size="sm"
          variant={bookmarked ? 'default' : 'secondary'}
          onClick={handleToggleBookmark}
          disabled={loading || saving}
        >
          <Bookmark size={13} className="me-1" />
          {bookmarked ? 'Bookmarked' : 'Bookmark lesson'}
        </Button>
      </div>

      {loading ? (
        <p className="small text-muted mb-0">Loading your study notes…</p>
      ) : (
        <>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Write key formulas, concepts, or exam reminders for this lesson..."
            aria-label="Personal study notes"
            rows={3}
          />
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <span className="text-muted" style={{ fontSize: '0.72rem' }}>
              {savedAt ? (
                <span className="d-inline-flex align-items-center gap-1">
                  <Check size={12} className="text-success" /> Saved to SQLite
                </span>
              ) : (
                'Private to your account'
              )}
            </span>
            <Button type="button" size="sm" variant="secondary" onClick={handleSaveNotes} disabled={saving}>
              {saving ? 'Saving…' : 'Save notes'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
