import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkInWithCode,
  createAttendanceSession,
  deleteAttendanceSession,
  fetchAttendanceData,
  markStudentAttendance,
  toggleAttendanceSession
} from '../services/attendanceService.ts';

describe('attendanceService', () => {
  it('supports session creation, roll-call marking, check-in, and deletion', async () => {
    const originalFetch = globalThis.fetch;
    const calls: Array<{ url: string; method: string }> = [];

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({ url, method });
      if (method === 'GET') {
        return new Response(JSON.stringify([{ id: 's1', title: 'Lab 1' }]), { status: 200 });
      }
      if (url.endsWith('/checkin')) {
        return new Response(JSON.stringify({ session_title: 'Lab 1', status: 'present' }), {
          status: 200
        });
      }
      if (method === 'POST') {
        return new Response(JSON.stringify({ id: 's2', title: 'Lab 2', join_code: 'ABC123' }), {
          status: 201
        });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as typeof fetch;

    try {
      const list = await fetchAttendanceData();
      assert.equal(list.length, 1);

      const created = await createAttendanceSession({
        course_id: 'c1',
        title: 'Lab 2',
        session_date: '2026-12-06'
      });
      assert.equal(created.join_code, 'ABC123');

      await toggleAttendanceSession('s2', 'closed');
      await markStudentAttendance({ session_id: 's2', user_id: 'u1', status: 'late' });
      const checkedIn = await checkInWithCode('ABC123');
      assert.equal(checkedIn.status, 'present');
      await deleteAttendanceSession('s2');

      assert.deepEqual(
        calls.map((c) => c.method),
        ['GET', 'POST', 'PATCH', 'PATCH', 'POST', 'DELETE']
      );
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
