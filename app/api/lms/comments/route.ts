import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { parseJsonBody, requireApiAuth } from '@/lib/apiAuth';
import { getSqliteDb } from '@/lib/sqliteDb';

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const lessonId = url.searchParams.get('lesson_id');
  if (!lessonId) {
    return NextResponse.json({ message: 'lesson_id is required.' }, { status: 400 });
  }

  try {
    const db = getSqliteDb();
    const rows = db
      .prepare(
        `SELECT c.id, c.lesson_id, c.user_id, c.author_name, c.body, c.created_at, p.avatar_url
         FROM lesson_comments c
         LEFT JOIN profiles p ON p.user_id = c.user_id
         WHERE c.lesson_id = ?
         ORDER BY c.created_at ASC`
      )
      .all(lessonId);

    return NextResponse.json(rows);
  } catch {
    return NextResponse.json({ message: 'Unable to load comments.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const parsed = await parseJsonBody<{
    lesson_id?: string;
    body?: string;
  }>(request);
  if (parsed.error) return parsed.error;

  const lessonId = parsed.data.lesson_id?.trim();
  const body = parsed.data.body?.trim();
  if (!lessonId || !body) {
    return NextResponse.json({ message: 'lesson_id and body are required.' }, { status: 400 });
  }

  const first = String(auth.user.user_metadata?.first_name ?? '').trim();
  const last = String(auth.user.user_metadata?.last_name ?? '').trim();
  const authorName = `${first} ${last}`.trim() || auth.user.email || 'Learner';
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  try {
    const db = getSqliteDb();
    db.prepare(
      `INSERT INTO lesson_comments (id, lesson_id, user_id, author_name, body, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(id, lessonId, auth.user.id, authorName, body, now);

    return NextResponse.json(
      { id, lesson_id: lessonId, user_id: auth.user.id, author_name: authorName, body, created_at: now },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ message: 'Unable to post comment.' }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const url = new URL(request.url);
  const id = url.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ message: 'Comment id is required.' }, { status: 400 });
  }

  try {
    const db = getSqliteDb();
    const result =
      auth.role === 'administrator'
        ? db.prepare('DELETE FROM lesson_comments WHERE id = ?').run(id)
        : db.prepare('DELETE FROM lesson_comments WHERE id = ? AND user_id = ?').run(id, auth.user.id);

    const changes = Number((result as { changes?: number | bigint }).changes ?? 0);
    if (changes === 0) {
      return NextResponse.json({ message: 'Comment not found.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch {
    return NextResponse.json({ message: 'Unable to delete comment.' }, { status: 500 });
  }
}
