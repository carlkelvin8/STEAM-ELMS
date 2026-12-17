import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { logActivity } from '@/lib/activityLogger';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{ join_code?: string }>(request);
  if (parsed.error) return parsed.error;

  const joinCode = parsed.data.join_code?.trim().toUpperCase();
  if (!joinCode) {
    return NextResponse.json({ message: 'Join code is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  const session = db
    .prepare(
      `SELECT id, course_id, title, status
       FROM attendance_sessions
       WHERE UPPER(join_code) = ?
       ORDER BY created_at DESC
       LIMIT 1`
    )
    .get(joinCode) as
    | { id: string; course_id: string; title: string; status: string }
    | undefined;

  if (!session) {
    return NextResponse.json({ message: 'Invalid attendance code.' }, { status: 404 });
  }

  if (session.status !== 'open') {
    return NextResponse.json({ message: 'This attendance session is closed.' }, { status: 400 });
  }

  if (auth.role === 'student') {
    const enrolled = db
      .prepare(
        `SELECT id FROM enrollments WHERE course_id = ? AND user_id = ? AND status != 'dropped'`
      )
      .get(session.course_id, auth.user.id) as { id: string } | undefined;
    if (!enrolled) {
      return NextResponse.json(
        { message: 'You must be enrolled in this course to check in.' },
        { status: 403 }
      );
    }
  }

  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT id, status FROM attendance_records WHERE session_id = ? AND user_id = ?')
    .get(session.id, auth.user.id) as { id: string; status: string } | undefined;

  if (existing) {
    return NextResponse.json({
      session_title: session.title,
      status: existing.status
    });
  }

  db.prepare(
    `INSERT INTO attendance_records (id, session_id, user_id, status, checked_in_at)
     VALUES (?, ?, ?, 'present', ?)`
  ).run(crypto.randomUUID(), session.id, auth.user.id, now);

  logActivity({
    userId: auth.user.id,
    actorEmail: auth.user.email ?? '',
    action: 'attendance_checkin',
    entityType: 'attendance_session',
    entityId: session.id,
    detail: `Checked in to "${session.title}"`
  });

  return NextResponse.json({
    session_title: session.title,
    status: 'present'
  });
}
