import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { signSessionToken, verifySessionToken } from '../lib/sessionToken.ts';

describe('sessionToken', () => {
  it('signs and verifies a valid session payload', async () => {
    const token = await signSessionToken({
      userId: 'user-123',
      email: 'student@saintfrancis.edu',
      role: 'student',
      firstName: 'Alex',
      lastName: 'Rivera',
      exp: Date.now() + 60_000
    });

    const verified = await verifySessionToken(token);
    assert.ok(verified);
    assert.equal(verified.userId, 'user-123');
    assert.equal(verified.email, 'student@saintfrancis.edu');
    assert.equal(verified.role, 'student');
    assert.equal(verified.firstName, 'Alex');
  });

  it('rejects an expired token', async () => {
    const token = await signSessionToken({
      userId: 'user-123',
      email: 'student@saintfrancis.edu',
      role: 'student',
      firstName: 'Alex',
      lastName: 'Rivera',
      exp: Date.now() - 10_000
    });

    const verified = await verifySessionToken(token);
    assert.equal(verified, null);
  });

  it('rejects a tampered token', async () => {
    const token = await signSessionToken({
      userId: 'user-123',
      email: 'student@saintfrancis.edu',
      role: 'student',
      firstName: 'Alex',
      lastName: 'Rivera',
      exp: Date.now() + 60_000
    });

    const parts = token.split('.');
    const tampered = `${parts[0]}.invalidSignature`;
    const verified = await verifySessionToken(tampered);
    assert.equal(verified, null);
  });

  it('rejects malformed tokens', async () => {
    assert.equal(await verifySessionToken('not-a-token'), null);
    assert.equal(await verifySessionToken(''), null);
  });

  it('fails fast in production when auth secrets are unset', async () => {
    const env = process.env as Record<string, string | undefined>;
    const prevNodeEnv = env.NODE_ENV;
    const prevLocalSecret = env.LOCAL_AUTH_SECRET;
    const prevServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;

    try {
      env.NODE_ENV = 'production';
      delete env.LOCAL_AUTH_SECRET;
      delete env.SUPABASE_SERVICE_ROLE_KEY;

      await assert.rejects(
        () =>
          signSessionToken({
            userId: 'user-123',
            email: 'student@saintfrancis.edu',
            role: 'student',
            firstName: 'Alex',
            lastName: 'Rivera',
            exp: Date.now() + 60_000
          }),
        /LOCAL_AUTH_SECRET or SUPABASE_SERVICE_ROLE_KEY must be set in production/
      );

      env.LOCAL_AUTH_SECRET = 'prod-test-secret';
      const token = await signSessionToken({
        userId: 'user-123',
        email: 'student@saintfrancis.edu',
        role: 'student',
        firstName: 'Alex',
        lastName: 'Rivera',
        exp: Date.now() + 60_000
      });
      const verified = await verifySessionToken(token);
      assert.ok(verified);
      assert.equal(verified.userId, 'user-123');
    } finally {
      if (prevNodeEnv === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = prevNodeEnv;

      if (prevLocalSecret === undefined) delete env.LOCAL_AUTH_SECRET;
      else env.LOCAL_AUTH_SECRET = prevLocalSecret;

      if (prevServiceKey === undefined) delete env.SUPABASE_SERVICE_ROLE_KEY;
      else env.SUPABASE_SERVICE_ROLE_KEY = prevServiceKey;
    }
  });
});
