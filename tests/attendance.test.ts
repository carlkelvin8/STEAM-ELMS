import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeAttendanceSummary, generateAttendanceCode } from '../lib/attendance.ts';

describe('attendance helpers', () => {
  it('generates 6-character uppercase join codes', () => {
    const code = generateAttendanceCode();
    assert.equal(code.length, 6);
    assert.match(code, /^[A-Z0-9]{6}$/);
  });

  it('computes attendance summary and attendance rate', () => {
    const summary = computeAttendanceSummary([
      { status: 'present' },
      { status: 'late' },
      { status: 'absent' },
      { status: 'present' }
    ]);

    assert.equal(summary.total, 4);
    assert.equal(summary.present, 2);
    assert.equal(summary.late, 1);
    assert.equal(summary.absent, 1);
    assert.equal(summary.rate, 75);
  });

  it('returns 100% rate when no records exist yet', () => {
    const summary = computeAttendanceSummary([]);
    assert.equal(summary.total, 0);
    assert.equal(summary.rate, 100);
  });
});
