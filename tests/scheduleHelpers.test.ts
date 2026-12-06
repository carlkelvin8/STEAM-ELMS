import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getWeekDays, normalizeDateKey, toDateKey } from '../lib/schedule.ts';

describe('schedule helpers', () => {
  it('formats local dates into YYYY-MM-DD keys', () => {
    const key = toDateKey(new Date(2026, 11, 6)); // Dec 6, 2026
    assert.equal(key, '2026-12-06');
  });

  it('builds a Monday-to-Sunday 7-day week around a base date', () => {
    const sunday = new Date(2026, 11, 6); // Sunday Dec 6, 2026
    const currentWeek = getWeekDays(0, sunday);
    assert.equal(currentWeek.length, 7);
    assert.equal(toDateKey(currentWeek[0]), '2026-11-30'); // Monday
    assert.equal(toDateKey(currentWeek[6]), '2026-12-06'); // Sunday

    const nextWeek = getWeekDays(1, sunday);
    assert.equal(toDateKey(nextWeek[0]), '2026-12-07');
    assert.equal(toDateKey(nextWeek[6]), '2026-12-13');
  });

  it('normalizes ISO strings and YYYY-MM-DD dates safely', () => {
    assert.equal(normalizeDateKey('2026-12-20T14:30:00.000Z'), '2026-12-20');
    assert.equal(normalizeDateKey('2026-12-15'), '2026-12-15');
    assert.equal(normalizeDateKey('not-a-date'), null);
    assert.equal(normalizeDateKey(null), null);
  });
});
