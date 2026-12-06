import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateAtRiskLearners } from '../lib/atRiskAlerts.ts';

describe('evaluateAtRiskLearners', () => {
  it('flags low quiz averages, stalled progress, and missed attendance sessions', () => {
    const alerts = evaluateAtRiskLearners([
      {
        id: 'enr-1',
        userId: 'u-1',
        studentName: 'Alex Rivera',
        email: 'alex@saintfrancis.edu',
        courseId: 'c-1',
        courseTitle: 'Robotics 101',
        progress: 20,
        status: 'active',
        avgScore: 55,
        missedSessions: 2
      },
      {
        id: 'enr-2',
        userId: 'u-2',
        studentName: 'Mia Chen',
        email: 'mia@saintfrancis.edu',
        courseId: 'c-1',
        courseTitle: 'Robotics 101',
        progress: 80,
        status: 'active',
        avgScore: 92,
        missedSessions: 0
      },
      {
        id: 'enr-3',
        userId: 'u-3',
        studentName: 'Noah Cruz',
        email: 'noah@saintfrancis.edu',
        courseId: 'c-1',
        courseTitle: 'Robotics 101',
        progress: 65,
        status: 'active',
        avgScore: 62,
        missedSessions: 0
      }
    ]);

    assert.equal(alerts.length, 2);
    assert.equal(alerts[0].id, 'enr-1');
    assert.equal(alerts[0].riskLevel, 'high');
    assert.equal(alerts[0].reasons.length, 3);
    assert.equal(alerts[1].id, 'enr-3');
    assert.equal(alerts[1].riskLevel, 'medium');
    assert.deepEqual(alerts[1].reasons, ['Low quiz avg (62%)']);
  });

  it('does not flag completed courses even if progress field is below threshold', () => {
    const alerts = evaluateAtRiskLearners([
      {
        id: 'enr-4',
        userId: 'u-4',
        studentName: 'Sam Lee',
        email: 'sam@saintfrancis.edu',
        courseId: 'c-2',
        courseTitle: 'Physics Lab',
        progress: 30,
        status: 'completed',
        avgScore: 88,
        missedSessions: 0
      }
    ]);

    assert.equal(alerts.length, 0);
  });
});
