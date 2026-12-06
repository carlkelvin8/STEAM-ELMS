export type LessonNoteItem = {
  id: string;
  user_id: string;
  lesson_id: string;
  bookmarked: boolean;
  notes: string;
  updated_at: string;
};

export async function fetchLessonNotes(lessonId?: string): Promise<LessonNoteItem[]> {
  const url = lessonId
    ? `/api/lms/lesson-notes?lesson_id=${encodeURIComponent(lessonId)}`
    : '/api/lms/lesson-notes';
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Unable to load lesson notes');
  }
  return response.json();
}

export async function saveLessonNote(payload: {
  lesson_id: string;
  bookmarked?: boolean;
  notes?: string;
}): Promise<LessonNoteItem> {
  const response = await fetch('/api/lms/lesson-notes', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to save lesson note');
  }
  return response.json();
}
