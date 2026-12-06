import crypto from 'node:crypto';
import { getSqliteDb } from './sqliteDb.ts';

export function logActivity(entry: {
  userId?: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  detail?: string | null;
}): void {
  try {
    const db = getSqliteDb();
    db.prepare(
      `INSERT INTO activity_logs (id, user_id, actor_email, action, entity_type, entity_id, detail, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      entry.userId ?? null,
      entry.actorEmail,
      entry.action,
      entry.entityType,
      entry.entityId ?? null,
      entry.detail ?? null,
      new Date().toISOString()
    );
  } catch {
    // Logging must never break the primary operation.
  }
}
