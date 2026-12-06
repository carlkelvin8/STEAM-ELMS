import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements,
  updateAnnouncement
} from '../services/announcementService.ts';

describe('announcementService', () => {
  it('fetches, creates, updates, and deletes announcements with priority and pin state', async () => {
    const originalFetch = globalThis.fetch;
    const methods: string[] = [];
    const payloads: Array<Record<string, unknown>> = [];

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      methods.push(method);
      if (init?.body && typeof init.body === 'string') {
        payloads.push(JSON.parse(init.body));
      }
      if (method === 'GET') {
        return new Response(
          JSON.stringify([{ id: 'an1', title: 'Welcome', priority: 'normal', pinned: false }]),
          { status: 200 }
        );
      }
      if (method === 'POST') {
        return new Response(
          JSON.stringify({
            id: 'an2',
            title: 'Exam Week',
            body: 'Study hard',
            target_role: 'student',
            priority: 'urgent',
            pinned: true
          }),
          { status: 201 }
        );
      }
      if (method === 'PATCH') {
        return new Response(
          JSON.stringify({
            id: 'an2',
            title: 'Exam Week Updated',
            body: 'Study hard',
            target_role: 'all',
            priority: 'important',
            pinned: false
          }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const list = await fetchAnnouncements();
      assert.equal(list.length, 1);

      const created = await createAnnouncement({
        title: 'Exam Week',
        body: 'Study hard',
        target_role: 'student',
        priority: 'urgent',
        pinned: true
      });
      assert.equal(created.id, 'an2');
      assert.equal(created.priority, 'urgent');
      assert.equal(created.pinned, true);

      const updated = await updateAnnouncement({
        id: 'an2',
        title: 'Exam Week Updated',
        target_role: 'all',
        priority: 'important',
        pinned: false
      });
      assert.equal(updated.title, 'Exam Week Updated');
      assert.equal(updated.pinned, false);

      await deleteAnnouncement('an2');
      assert.deepEqual(methods, ['GET', 'POST', 'PATCH', 'DELETE']);
      assert.equal(payloads.length, 2);
      assert.equal(payloads[0].priority, 'urgent');
      assert.equal(payloads[1].pinned, false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
