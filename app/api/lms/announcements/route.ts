import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const db = getSqliteDb();
  const rows = db
    .prepare(
      `SELECT id, course_id, author_id, author_name, title, body, target_role, created_at
       FROM announcements
       ORDER BY created_at DESC
       LIMIT 20`
    )
    .all();

  return NextResponse.json(rows);
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    course_id?: string;
    title?: string;
    body?: string;
    target_role?: 'all' | 'student' | 'instructor';
  }>(request);
  if (parsed.error) return parsed.error;

  const title = parsed.data.title?.trim();
  const body = parsed.data.body?.trim();
  if (!title || !body) {
    return NextResponse.json({ message: 'Title and message body are required.' }, { status: 400 });
  }

  const first = String(auth.user.user_metadata?.first_name ?? '').trim();
  const last = String(auth.user.user_metadata?.last_name ?? '').trim();
  const authorName = `${first} ${last}`.trim() || auth.user.email || 'Instructor';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const targetRole = parsed.data.target_role ?? 'all';

  const db = getSqliteDb();
  db.prepare(
    `INSERT INTO announcements (id, course_id, author_id, author_name, title, body, target_role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, parsed.data.course_id || null, auth.user.id, authorName, title, body, targetRole, now);

  return NextResponse.json(
    {
      id,
      course_id: parsed.data.course_id || null,
      author_id: auth.user.id,
      author_name: authorName,
      title,
      body,
      target_role: targetRole,
      created_at: now
    },
    { status: 201 }
  );
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth(['instructor', 'administrator']);
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Announcement id is required.' }, { status: 400 });
  }

  const db = getSqliteDb();
  if (auth.role === 'administrator') {
    db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  } else {
    db.prepare('DELETE FROM announcements WHERE id = ? AND author_id = ?').run(id, auth.user.id);
  }

  return NextResponse.json({ deleted: true, id });
}
