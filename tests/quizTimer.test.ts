import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCountdown,
  isLowTimeWarning,
  resolveQuizTimeLimitMinutes
} from '../lib/quizTimer.ts';

describe('quizTimer helpers', () => {
  it('resolves time_limit_minutes from metadata or direct fields and returns null when untimed', () => {
    assert.equal(resolveQuizTimeLimitMinutes(null), null);
    assert.equal(resolveQuizTimeLimitMinutes({ metadata: {} }), null);
    assert.equal(resolveQuizTimeLimitMinutes({ metadata: { time_limit_minutes: 0 } }), null);
    assert.equal(resolveQuizTimeLimitMinutes({ metadata: { time_limit_minutes: 25 } }), 25);
    assert.equal(resolveQuizTimeLimitMinutes({ time_limit_minutes: 45 }), 45);
    assert.equal(resolveQuizTimeLimitMinutes({ duration_minutes: 15 }), 15);
    assert.equal(resolveQuizTimeLimitMinutes({ metadata: { time_limit_minutes: 999 } }), 300);
  });

  it('formats countdown seconds into MM:SS and H:MM:SS', () => {
    assert.equal(formatCountdown(0), '00:00');
    assert.equal(formatCountdown(59), '00:59');
    assert.equal(formatCountdown(60), '01:00');
    assert.equal(formatCountdown(905), '15:05');
    assert.equal(formatCountdown(3665), '1:01:05');
  });

  it('triggers low-time warning at 60 seconds or below while > 0', () => {
    assert.equal(isLowTimeWarning(null), false);
    assert.equal(isLowTimeWarning(61), false);
    assert.equal(isLowTimeWarning(60), true);
    assert.equal(isLowTimeWarning(1), true);
    assert.equal(isLowTimeWarning(0), false);
  });
});
