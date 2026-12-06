import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAnnouncement,
  deleteAnnouncement,
  fetchAnnouncements
} from '../services/announcementService.ts';

describe('announcementService', () => {
  it('fetches, creates, and deletes announcements', async () => {
    const originalFetch = globalThis.fetch;
    const methods: string[] = [];

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      methods.push(method);
      if (method === 'GET') {
        return new Response(JSON.stringify([{ id: 'an1', title: 'Welcome' }]), { status: 200 });
      }
      if (method === 'POST') {
        return new Response(JSON.stringify({ id: 'an2', title: 'Exam Week', body: 'Study hard' }), {
          status: 201
        });
      }
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const list = await fetchAnnouncements();
      assert.equal(list.length, 1);

      const created = await createAnnouncement({ title: 'Exam Week', body: 'Study hard' });
      assert.equal(created.id, 'an2');

      await deleteAnnouncement('an2');
      assert.deepEqual(methods, ['GET', 'POST', 'DELETE']);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
