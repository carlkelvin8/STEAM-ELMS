import { NextResponse } from 'next/server';
import { requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET() {
  const auth = await requireApiAuth(['administrator']);
  if (auth.error) return auth.error;

  try {
    const db = getSqliteDb();
    const rows = db
      .prepare(
        `SELECT id, user_id, actor_email, action, entity_type, entity_id, detail, created_at
         FROM activity_logs
         ORDER BY created_at DESC
         LIMIT 50`
      )
      .all();

    return NextResponse.json(rows);
  } catch {
    return NextResponse.json({ message: 'Unable to load activity logs.' }, { status: 500 });
  }
}
