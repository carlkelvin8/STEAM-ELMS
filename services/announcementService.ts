export type AnnouncementPriority = 'normal' | 'important' | 'urgent';
export type AnnouncementAudience = 'all' | 'student' | 'instructor';

export type AnnouncementItem = {
  id: string;
  course_id: string | null;
  course_title?: string | null;
  author_id: string;
  author_name: string;
  title: string;
  body: string;
  target_role: AnnouncementAudience;
  priority: AnnouncementPriority;
  pinned: boolean;
  created_at: string;
};

export async function fetchAnnouncements(): Promise<AnnouncementItem[]> {
  const response = await fetch('/api/lms/announcements');
  if (!response.ok) {
    throw new Error('Unable to load announcements');
  }
  return response.json();
}

export async function createAnnouncement(payload: {
  title: string;
  body: string;
  course_id?: string | null;
  target_role?: AnnouncementAudience;
  priority?: AnnouncementPriority;
  pinned?: boolean;
}): Promise<AnnouncementItem> {
  const response = await fetch('/api/lms/announcements', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to post announcement');
  }
  return response.json();
}

export async function updateAnnouncement(payload: {
  id: string;
  title?: string;
  body?: string;
  course_id?: string | null;
  target_role?: AnnouncementAudience;
  priority?: AnnouncementPriority;
  pinned?: boolean;
}): Promise<AnnouncementItem> {
  const response = await fetch('/api/lms/announcements', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update announcement');
  }
  return response.json();
}

export async function deleteAnnouncement(id: string): Promise<void> {
  const response = await fetch(`/api/lms/announcements?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete announcement');
  }
}
