import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getLandingStats } from '../lib/landingStats.ts';

describe('landingStats', () => {
  it('returns 4 live platform stat entries from SQLite', () => {
    const stats = getLandingStats();
    assert.equal(stats.length, 4);

    const byLabel = new Map(stats.map((s) => [s.label, s.value]));
    assert.ok(Number(byLabel.get('Active learners')?.replace(/,/g, '')) >= 1);
    assert.ok(Number(byLabel.get('Published courses')?.replace(/,/g, '')) >= 1);
    assert.match(byLabel.get('Average completion rate') ?? '', /^\d+%$/);
    assert.equal(byLabel.get('Role-tailored workspaces'), '3');
  });
});
