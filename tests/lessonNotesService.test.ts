import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchLessonNotes, saveLessonNote } from '../services/lessonNotesService.ts';

describe('lessonNotesService', () => {
  it('fetches and saves lesson bookmarks and study notes', async () => {
    const originalFetch = globalThis.fetch;
    const calls: Array<{ url: string; method: string }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({ url, method });

      if (method === 'GET') {
        return new Response(
          JSON.stringify([
            {
              id: 'ln1',
              user_id: 'u1',
              lesson_id: 'les1',
              bookmarked: true,
              notes: 'Review Newton laws',
              updated_at: '2026-12-06T12:00:00.000Z'
            }
          ]),
          { status: 200 }
        );
      }

      return new Response(
        JSON.stringify({
          id: 'ln1',
          user_id: 'u1',
          lesson_id: 'les1',
          bookmarked: true,
          notes: 'Updated formula sheet',
          updated_at: '2026-12-06T12:05:00.000Z'
        }),
        { status: 200 }
      );
    }) as typeof fetch;

    try {
      const rows = await fetchLessonNotes('les1');
      assert.equal(rows.length, 1);
      assert.equal(rows[0].bookmarked, true);

      const saved = await saveLessonNote({
        lesson_id: 'les1',
        bookmarked: true,
        notes: 'Updated formula sheet'
      });
      assert.equal(saved.notes, 'Updated formula sheet');
      assert.deepEqual(calls, [
        { url: '/api/lms/lesson-notes?lesson_id=les1', method: 'GET' },
        { url: '/api/lms/lesson-notes', method: 'PUT' }
      ]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
