import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  hashResetToken,
  RESET_TOKEN_TTL_MS
} from '../lib/passwordReset.ts';
import { getSqliteDb, hashPassword, verifyPassword } from '../lib/sqliteDb.ts';

describe('passwordReset', () => {
  it('creates a hashed single-use token, resets password, and rejects replay/expiry', () => {
    const db = getSqliteDb();
    const userId = crypto.randomUUID();
    const email = `reset-test-${Date.now()}@saintfrancis.edu`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO app_users (id, email, password_hash, user_metadata, created_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(userId, email, hashPassword('OldPass123!'), '{}', now, now);

    try {
      const startMs = Date.now();
      const { token } = createPasswordResetToken(userId, startMs);
      assert.equal(token.length, 64);

      // Verify raw token is NOT stored; only SHA-256 hash is persisted
      const stored = db
        .prepare('SELECT token_hash FROM password_reset_tokens WHERE user_id = ?')
        .get(userId) as { token_hash: string } | undefined;
      assert.equal(stored?.token_hash, hashResetToken(token));
      assert.notEqual(stored?.token_hash, token);

      // Expired token must be rejected
      const expired = consumePasswordResetToken(token, 'NewPass123!', startMs + RESET_TOKEN_TTL_MS + 1000);
      assert.equal(expired.ok, false);

      // Valid token succeeds and updates password hash
      const success = consumePasswordResetToken(token, 'NewPass123!', startMs + 5000);
      assert.equal(success.ok, true);
      if (success.ok) {
        assert.equal(success.userId, userId);
        assert.equal(success.email, email);
      }

      const updatedUser = db
        .prepare('SELECT password_hash FROM app_users WHERE id = ?')
        .get(userId) as { password_hash: string };
      assert.equal(verifyPassword('NewPass123!', updatedUser.password_hash), true);
      assert.equal(verifyPassword('OldPass123!', updatedUser.password_hash), false);

      // Replay of already-used token must be rejected
      const replay = consumePasswordResetToken(token, 'AnotherPass123!', startMs + 6000);
      assert.equal(replay.ok, false);
    } finally {
      db.prepare('DELETE FROM app_users WHERE id = ?').run(userId);
    }
  });
});
