'use client';

import { useCallback, useEffect, useState } from 'react';
import { Megaphone, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  AnnouncementItem,
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements
} from '@/services/announcementService';

export function AnnouncementsPanel({
  canPost,
  currentUserId
}: {
  canPost: boolean;
  currentUserId?: string;
}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setItems(await fetchAnnouncements());
    } catch {
      setItems([]);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handlePost = async () => {
    if (!title.trim() || !body.trim()) return;
    setSaving(true);
    try {
      await createAnnouncement({ title: title.trim(), body: body.trim() });
      setTitle('');
      setBody('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteAnnouncement(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="d-flex align-items-center gap-2">
          <Megaphone size={18} className="text-primary" />
          <CardTitle className="mb-0">Announcements</CardTitle>
        </div>
        <CardDescription>Course and platform updates from instructors and administrators.</CardDescription>
      </CardHeader>
      <div className="card-body pt-0">
        {canPost ? (
          <div className="rounded-3 border p-3 mb-3 d-grid gap-2">
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
            />
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Share an update with learners..."
            />
            <div className="d-flex justify-content-end">
              <Button size="sm" onClick={handlePost} disabled={saving || !title.trim() || !body.trim()}>
                {saving ? 'Posting…' : 'Post announcement'}
              </Button>
            </div>
          </div>
        ) : null}

        {items.length === 0 ? (
          <p className="small text-muted mb-0">No announcements posted yet.</p>
        ) : (
          <div className="d-grid gap-2">
            {items.map((item) => (
              <div key={item.id} className="rounded-3 border p-3 d-flex justify-content-between gap-3">
                <div className="min-w-0">
                  <div className="d-flex align-items-center gap-2 mb-1">
                    <span className="fw-semibold text-strong">{item.title}</span>
                    <Badge variant="secondary">{item.author_name}</Badge>
                  </div>
                  <p className="small mb-0">{item.body}</p>
                </div>
                {canPost && currentUserId === item.author_id ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 size={14} />
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
