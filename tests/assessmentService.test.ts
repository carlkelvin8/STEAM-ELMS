import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createAssessment,
  deleteAssessment,
  fetchAssessments,
  gradeAttempt,
  submitAttempt,
  updateAssessment
} from '../services/assessmentService.ts';

describe('assessmentService', () => {
  it('supports assessment CRUD and attempt grading', async () => {
    const originalFetch = globalThis.fetch;
    const methods: string[] = [];

    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? 'GET';
      methods.push(method);
      if (method === 'GET') {
        return new Response(JSON.stringify([{ id: 'a1', title: 'Quiz 1' }]), { status: 200 });
      }
      if (method === 'POST') {
        return new Response(JSON.stringify({ id: 'a2', title: 'Quiz 2', score: 100, status: 'graded' }), {
          status: 201
        });
      }
      if (method === 'PATCH') {
        return new Response(JSON.stringify({ id: 'a2', title: 'Quiz 2 Edited', status: 'graded' }), {
          status: 200
        });
      }
      return new Response(JSON.stringify({ deleted: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const list = await fetchAssessments('u1');
      assert.equal(list.length, 1);

      const created = await createAssessment({
        title: 'Quiz 2',
        course_id: 'c1',
        assessment_type: 'quiz',
        due_date: '2026-12-31',
        max_attempts: 1,
        published: true,
        created_by: 'u1'
      });
      assert.equal(created.id, 'a2');

      const updated = await updateAssessment('a2', { title: 'Quiz 2 Edited' });
      assert.equal(updated.title, 'Quiz 2 Edited');

      const attempt = await submitAttempt({
        assessment_id: 'a2',
        user_id: 'u2',
        answers: []
      });
      assert.equal(attempt.score, 100);

      const graded = await gradeAttempt({
        attempt_id: attempt.id,
        score: 95,
        status: 'graded'
      });
      assert.equal(graded.status, 'graded');

      await deleteAssessment('a2');
      assert.deepEqual(methods, ['GET', 'POST', 'PATCH', 'POST', 'PATCH', 'DELETE']);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
