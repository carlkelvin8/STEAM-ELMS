import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANALYTICS_MAX_EVENTS_PER_IP,
  ANALYTICS_WINDOW_MS,
  checkAnalyticsRateLimit,
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIp,
  LOGIN_MAX_ATTEMPTS_PER_ACCOUNT,
  LOGIN_MAX_ATTEMPTS_PER_IP,
  LOGIN_WINDOW_MS,
  recordFailedLogin,
  resetAllRateLimits
} from '../lib/rateLimit.ts';
import { getSessionCookieOptions } from '../lib/sessionToken.ts';

describe('login rate limiting & session cookie options', () => {
  beforeEach(() => {
    resetAllRateLimits();
  });

  it('locks an account after 5 failed attempts and unlocks after the window expires', () => {
    const start = 1_000_000;
    const ip = '203.0.113.10';
    const email = 'Student@SaintFrancis.edu';

    for (let i = 0; i < LOGIN_MAX_ATTEMPTS_PER_ACCOUNT; i += 1) {
      const check = checkLoginRateLimit(ip, email, start + i * 1000);
      assert.equal(check.allowed, true);
      recordFailedLogin(ip, email, start + i * 1000);
    }

    const blocked = checkLoginRateLimit(ip, email.toLowerCase(), start + 10_000);
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSeconds > 0);

    // Different email from same IP is still allowed
    const otherAccount = checkLoginRateLimit(ip, 'other@saintfrancis.edu', start + 10_000);
    assert.equal(otherAccount.allowed, true);

    // After window expires, account unlocks
    const unlocked = checkLoginRateLimit(ip, email, start + LOGIN_WINDOW_MS + 10_000);
    assert.equal(unlocked.allowed, true);
    assert.equal(unlocked.remaining, LOGIN_MAX_ATTEMPTS_PER_ACCOUNT);
  });

  it('clears account failure count after a successful login', () => {
    const now = 2_000_000;
    const ip = '203.0.113.11';
    const email = 'alex@saintfrancis.edu';

    recordFailedLogin(ip, email, now);
    recordFailedLogin(ip, email, now + 1000);
    assert.equal(checkLoginRateLimit(ip, email, now + 2000).remaining, LOGIN_MAX_ATTEMPTS_PER_ACCOUNT - 2);

    clearLoginRateLimit(ip, email);
    assert.equal(checkLoginRateLimit(ip, email, now + 3000).remaining, LOGIN_MAX_ATTEMPTS_PER_ACCOUNT);
  });

  it('blocks password spraying from a single IP across different emails', () => {
    const now = 3_000_000;
    const ip = '198.51.100.42';

    for (let i = 0; i < LOGIN_MAX_ATTEMPTS_PER_IP; i += 1) {
      recordFailedLogin(ip, `user${i}@saintfrancis.edu`, now + i * 100);
    }

    const blocked = checkLoginRateLimit(ip, 'brandnew@saintfrancis.edu', now + 5000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);
  });

  it('extracts client IP from proxy headers with fallback', () => {
    const reqForwarded = new Request('http://localhost/api/auth/login', {
      headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' }
    });
    assert.equal(getClientIp(reqForwarded), '203.0.113.5');

    const reqRealIp = new Request('http://localhost/api/auth/login', {
      headers: { 'x-real-ip': '198.51.100.7' }
    });
    assert.equal(getClientIp(reqRealIp), '198.51.100.7');

    const reqLocal = new Request('http://localhost/api/auth/login');
    assert.equal(getClientIp(reqLocal), 'local');
  });

  it('returns hardened session cookie options with production secure flag', () => {
    const prevEnv = process.env.NODE_ENV;
    try {
      (process.env as Record<string, string | undefined>).NODE_ENV = 'production';
      const prodOpts = getSessionCookieOptions(3600);
      assert.equal(prodOpts.httpOnly, true);
      assert.equal(prodOpts.secure, true);
      assert.equal(prodOpts.sameSite, 'lax');
      assert.equal(prodOpts.path, '/');
      assert.equal(prodOpts.maxAge, 3600);

      (process.env as Record<string, string | undefined>).NODE_ENV = 'development';
      const devOpts = getSessionCookieOptions(0);
      assert.equal(devOpts.secure, false);
      assert.equal(devOpts.maxAge, 0);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
    }
  });

  it('rate-limits public analytics_events inserts per IP and resets after 1 minute', () => {
    const start = 5_000_000;
    const ip = '198.51.100.99';

    const firstBatch = checkAnalyticsRateLimit(ip, 10, start);
    assert.equal(firstBatch.allowed, true);
    assert.equal(firstBatch.remaining, ANALYTICS_MAX_EVENTS_PER_IP - 10);

    // Fill up to the 60/min cap
    for (let i = 0; i < 5; i += 1) {
      assert.equal(checkAnalyticsRateLimit(ip, 10, start + (i + 1) * 1000).allowed, true);
    }

    const blocked = checkAnalyticsRateLimit(ip, 1, start + 10_000);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSeconds > 0);

    // Resets after window expires
    const reset = checkAnalyticsRateLimit(ip, 1, start + ANALYTICS_WINDOW_MS + 1000);
    assert.equal(reset.allowed, true);
  });
});
