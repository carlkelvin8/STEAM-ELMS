import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { calculateLearnerXp, rankLeaderboard } from '../lib/gamification.ts';

describe('gamification', () => {
  it('calculates XP from progress, completions, attempts, and scores', () => {
    const xp = calculateLearnerXp({
      totalProgress: 100,
      completedCourses: 1,
      attemptsCount: 2,
      averageScore: 90
    });
    assert.equal(xp, 200 + 150 + 100 + 90);
  });

  it('ranks leaderboard entries in descending XP order', () => {
    const ranked = rankLeaderboard([
      { userId: 'u1', name: 'Alex', xp: 200, completedCourses: 0 },
      { userId: 'u2', name: 'Sam', xp: 450, completedCourses: 1 },
      { userId: 'u3', name: 'Bea', xp: 450, completedCourses: 1 }
    ]);

    assert.equal(ranked[0].userId, 'u3');
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[1].userId, 'u2');
    assert.equal(ranked[1].rank, 2);
    assert.equal(ranked[2].userId, 'u1');
    assert.equal(ranked[2].rank, 3);
  });
});
