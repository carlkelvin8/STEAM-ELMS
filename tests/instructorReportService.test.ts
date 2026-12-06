import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchInstructorReport } from '../services/instructorReportService.ts';

describe('instructorReportService', () => {
  it('fetches courseStats and studentRoster from /api/instructor/reports', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          courseStats: [{ id: 'c1', title: 'STEAM 101', enrollments: 3, avgProgress: 60, avgScore: 88 }],
          studentRoster: [{ id: 'e1', studentName: 'Alex Rivera', progress: 45 }]
        }),
        { status: 200 }
      )) as typeof fetch;

    try {
      const report = await fetchInstructorReport();
      assert.equal(report.courseStats.length, 1);
      assert.equal(report.courseStats[0].avgScore, 88);
      assert.equal(report.studentRoster[0].studentName, 'Alex Rivera');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
