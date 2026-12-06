import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createCourse,
  deleteCourse,
  fetchCourses,
  updateCourse,
  uploadLessonAsset
} from '../services/lmsService.ts';

describe('lmsService', () => {
  it('fetches courses from /api/lms/courses', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify([{ id: 'c1', title: 'STEAM 101' }]), {
        status: 200
      })) as typeof fetch;

    try {
      const courses = await fetchCourses('user-1');
      assert.equal(courses.length, 1);
      assert.equal(courses[0].title, 'STEAM 101');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('creates, updates, and deletes a course', async () => {
    const originalFetch = globalThis.fetch;
    const calls: Array<{ url: string; method: string }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      calls.push({ url: String(input), method });
      if (method === 'POST') {
        return new Response(JSON.stringify({ id: 'c2', title: 'New Course' }), { status: 201 });
      }
      if (method === 'PATCH') {
        return new Response(JSON.stringify({ id: 'c2', title: 'Updated Course' }), { status: 200 });
      }
      return new Response(JSON.stringify({ deleted: true, id: 'c2' }), { status: 200 });
    }) as typeof fetch;

    try {
      const created = await createCourse({
        title: 'New Course',
        level: 'beginner',
        created_by: 'user-1'
      });
      assert.equal(created.id, 'c2');

      const updated = await updateCourse('c2', { title: 'Updated Course' });
      assert.equal(updated.title, 'Updated Course');

      await deleteCourse('c2');
      assert.deepEqual(
        calls.map((c) => c.method),
        ['POST', 'PATCH', 'DELETE']
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('uploads lesson assets to /api/lms/upload', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({ path: '/uploads/m1/test.txt', publicUrl: '/uploads/m1/test.txt' }),
        { status: 201 }
      )) as typeof fetch;

    try {
      const file = new File(['hello'], 'test.txt', { type: 'text/plain' });
      const result = await uploadLessonAsset('m1', file);
      assert.equal(result.publicUrl, '/uploads/m1/test.txt');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
