import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateCourseModuleUnlocks,
  resolveCourseUnlockPolicy
} from '../lib/moduleUnlock.ts';

describe('moduleUnlock', () => {
  const modules = [
    { id: 'm-1', title: 'Module 1: Foundations', position: 1 },
    { id: 'm-2', title: 'Module 2: Robotics Lab', position: 2 },
    { id: 'm-3', title: 'Module 3: Capstone', position: 3 }
  ];

  const lessons = [
    { id: 'l-1', module_id: 'm-1', published: true },
    { id: 'l-2', module_id: 'm-1', published: true },
    { id: 'l-3', module_id: 'm-2', published: true },
    { id: 'l-4', module_id: 'm-3', published: true }
  ];

  it('unlocks all modules when sequential and quiz prerequisites are disabled', () => {
    const policy = resolveCourseUnlockPolicy({});
    const status = evaluateCourseModuleUnlocks({
      modules,
      lessons,
      completedLessonIds: new Set(),
      policy,
      hasCourseQuizzes: true,
      bestQuizScore: null
    });

    assert.equal(status['m-1'].unlocked, true);
    assert.equal(status['m-2'].unlocked, true);
    assert.equal(status['m-3'].unlocked, true);
  });

  it('locks Module 2 until Module 1 lessons are completed when sequentialUnlock is enabled', () => {
    const policy = resolveCourseUnlockPolicy({ sequential_unlock: true });

    const partial = evaluateCourseModuleUnlocks({
      modules,
      lessons,
      completedLessonIds: new Set(['l-1']),
      policy,
      hasCourseQuizzes: false,
      bestQuizScore: null
    });
    assert.equal(partial['m-1'].unlocked, true);
    assert.equal(partial['m-2'].unlocked, false);
    assert.match(partial['m-2'].lockReason ?? '', /Module 1: Foundations/);

    const completeM1 = evaluateCourseModuleUnlocks({
      modules,
      lessons,
      completedLessonIds: new Set(['l-1', 'l-2']),
      policy,
      hasCourseQuizzes: false,
      bestQuizScore: null
    });
    assert.equal(completeM1['m-2'].unlocked, true);
    assert.equal(completeM1['m-3'].unlocked, false);
  });

  it('requires passing quiz >= 70% when require_quiz_pass is enabled', () => {
    const policy = resolveCourseUnlockPolicy({
      sequential_unlock: true,
      require_quiz_pass: true,
      min_quiz_score: 70
    });

    const failedQuiz = evaluateCourseModuleUnlocks({
      modules,
      lessons,
      completedLessonIds: new Set(['l-1', 'l-2']),
      policy,
      hasCourseQuizzes: true,
      bestQuizScore: 65
    });
    assert.equal(failedQuiz['m-2'].unlocked, false);
    assert.match(failedQuiz['m-2'].lockReason ?? '', /70%/);

    const passedQuiz = evaluateCourseModuleUnlocks({
      modules,
      lessons,
      completedLessonIds: new Set(['l-1', 'l-2']),
      policy,
      hasCourseQuizzes: true,
      bestQuizScore: 80
    });
    assert.equal(passedQuiz['m-2'].unlocked, true);
  });
});
