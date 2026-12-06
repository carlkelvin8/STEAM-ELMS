import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { logActivity } from '../lib/activityLogger.ts';
import { getSqliteDb } from '../lib/sqliteDb.ts';

describe('activityLogger', () => {
  it('records activity events into SQLite activity_logs and cleans up', () => {
    const marker = `test-actor-${Date.now()}@saintfrancis.edu`;
    logActivity({
      actorEmail: marker,
      action: 'unit_test',
      entityType: 'test',
      detail: 'Testing activity logger'
    });

    const db = getSqliteDb();
    const row = db
      .prepare('SELECT id, actor_email, action FROM activity_logs WHERE actor_email = ?')
      .get(marker) as { id: string; actor_email: string; action: string } | undefined;

    assert.ok(row);
    assert.equal(row.actor_email, marker);
    assert.equal(row.action, 'unit_test');

    db.prepare('DELETE FROM activity_logs WHERE id = ?').run(row.id);
  });
});
