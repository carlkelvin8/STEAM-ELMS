'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type LessonComment = {
  id: string;
  lesson_id: string;
  user_id: string;
  author_name: string;
  avatar_url?: string | null;
  body: string;
  created_at: string;
};

export function LessonComments({
  lessonId,
  currentUserId
}: {
  lessonId: string;
  currentUserId: string;
}) {
  const [comments, setComments] = useState<LessonComment[]>([]);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/lms/comments?lesson_id=${encodeURIComponent(lessonId)}`);
    if (res.ok) {
      setComments(await res.json());
    }
  }, [lessonId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async () => {
    if (!draft.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/lms/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lesson_id: lessonId, body: draft.trim() })
      });
      if (res.ok) {
        setDraft('');
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/lms/comments?id=${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="border-top pt-3 mt-2">
      <p className="small fw-semibold text-strong d-flex align-items-center gap-1 mb-2">
        <MessageSquare size={14} /> Lesson discussion ({comments.length})
      </p>
      <div className="d-grid gap-2 mb-2" style={{ maxHeight: 180, overflowY: 'auto' }}>
        {comments.length === 0 ? (
          <p className="small text-muted mb-0">No comments yet. Start the discussion!</p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="rounded-3 border p-2 px-3 d-flex justify-content-between gap-2">
              <div className="d-flex gap-2 min-w-0">
                <span
                  className="avatar avatar--sm overflow-hidden flex-shrink-0"
                  style={{ width: 26, height: 26, fontSize: '0.68rem' }}
                >
                  {comment.avatar_url ? (
                    <img src={comment.avatar_url} alt="" className="w-100 h-100 object-fit-cover" />
                  ) : (
                    comment.author_name.slice(0, 2).toUpperCase()
                  )}
                </span>
                <div className="min-w-0">
                  <p className="small fw-semibold mb-0">{comment.author_name}</p>
                  <p className="small mb-0">{comment.body}</p>
                </div>
              </div>
              {comment.user_id === currentUserId ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Delete comment"
                  onClick={() => handleDelete(comment.id)}
                >
                  <Trash2 size={13} />
                </Button>
              ) : null}
            </div>
          ))
        )}
      </div>
      <div className="d-flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask a question or share notes..."
          aria-label="Lesson comment"
        />
        <Button size="sm" onClick={handleSubmit} disabled={saving || !draft.trim()}>
          {saving ? 'Posting…' : 'Post'}
        </Button>
      </div>
    </div>
  );
}
