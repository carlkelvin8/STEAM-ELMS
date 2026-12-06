import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getSqliteDb, hashPassword, verifyPassword } from '../lib/sqliteDb.ts';

describe('sqliteDb', () => {
  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('Password123!');
    assert.ok(hash.includes(':'));
    assert.equal(verifyPassword('Password123!', hash), true);
    assert.equal(verifyPassword('WrongPassword', hash), false);
  });

  it('rejects malformed password hashes', () => {
    assert.equal(verifyPassword('Password123!', 'invalid'), false);
    assert.equal(verifyPassword('Password123!', ''), false);
  });

  it('initializes schema and seeded demo accounts', () => {
    const db = getSqliteDb();
    const users = db.prepare('SELECT email FROM app_users').all() as Array<{ email: string }>;
    const emails = users.map((u) => u.email);
    assert.ok(emails.includes('student@saintfrancis.edu'));
    assert.ok(emails.includes('instructor@saintfrancis.edu'));
    assert.ok(emails.includes('admin@saintfrancis.edu'));
  });
});
