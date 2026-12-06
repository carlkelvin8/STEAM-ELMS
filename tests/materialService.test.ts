import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createMaterial, deleteMaterial, fetchMaterials } from '../services/materialService.ts';

describe('materialService', () => {
  it('fetches, creates, and deletes lesson materials', async () => {
    const originalFetch = globalThis.fetch;
    const methods: string[] = [];

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      methods.push(method);
      if (method === 'GET') {
        return new Response(JSON.stringify([{ id: 'm1', title: 'Slides' }]), { status: 200 });
      }
      if (method === 'POST') {
        return new Response(
          JSON.stringify({ id: 'm2', title: 'Lab Guide', source_url: '/uploads/1/guide.pdf' }),
          { status: 201 }
        );
      }
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const list = await fetchMaterials('lesson-1');
      assert.equal(list.length, 1);

      const created = await createMaterial({
        lesson_id: 'lesson-1',
        title: 'Lab Guide',
        material_type: 'document',
        source_url: '/uploads/1/guide.pdf'
      });
      assert.equal(created.id, 'm2');

      await deleteMaterial('m2');
      assert.deepEqual(methods, ['GET', 'POST', 'DELETE']);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
