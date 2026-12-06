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
});
